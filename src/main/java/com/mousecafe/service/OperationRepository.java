package com.mousecafe.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.config.BranchRules;
import com.mousecafe.config.OperationsConfig;
import com.mousecafe.mapper.OperationMapper;
import com.mousecafe.model.BranchOperation;
import com.mousecafe.model.DayRecord;
import com.mousecafe.model.GameState;
import com.mousecafe.persistence.PersistenceRows.BranchRow;
import com.mousecafe.persistence.PersistenceRows.PackageRow;
import com.mousecafe.persistence.PersistenceRows.ReceiptRow;
import com.mousecafe.persistence.PersistenceRows.StockRow;
import com.mousecafe.persistence.PersistenceRows.WarehouseRow;
import java.io.IOException;
import java.util.LinkedHashSet;
import java.util.List;
import org.springframework.stereotype.Repository;

/** Participates in PlayerStore's per-account transaction. */
@Repository
public class OperationRepository {

    private final OperationMapper mapper;
    private final ObjectMapper json;

    public OperationRepository(OperationMapper mapper, ObjectMapper json) {
        this.mapper = mapper;
        this.json = json;
    }

    public void load(long userId, PlayerStore.PlayerData player) throws IOException {
        loadWalletAndRights(userId, player);
        String branchId = player.currentBranchId;
        BranchRow saved = mapper.findBranch(userId, branchId);
        player.operation = new BranchOperation();
        if (saved == null) createBranch(userId, player);
        else restoreBranch(userId, branchId, player, saved);
        if (!BranchRules.dailyCycle(branchId)) {
            player.operation.phase = "CONTINUOUS";
            player.operation.elapsed = 0;
        }
        player.operation.cups = player.game.productionCups;
        player.wallet.installedUpgrades = player.operation.installed;
    }

    private void loadWalletAndRights(long userId, PlayerStore.PlayerData player) {
        mapper.initializeWallet(userId, player.wallet.coins);
        player.wallet.coins = mapper.findCoins(userId);
        if (!player.wallet.ownedRecipes.isEmpty()) mapper.addRecipes(
            userId,
            player.wallet.ownedRecipes
        );
        player.wallet.ownedRecipes = new LinkedHashSet<>(mapper.findRecipes(userId));
        if (!player.unlockedBranches.isEmpty()) mapper.addBranches(userId, player.unlockedBranches);
        player.unlockedBranches = new LinkedHashSet<>(mapper.findBranches(userId));
    }

    private void createBranch(long userId, PlayerStore.PlayerData player) throws IOException {
        boolean importLegacyProgress = !player.operationsMigrated;
        if (!importLegacyProgress) {
            player.game = new GameState();
            player.previousStats = null;
        }
        if (importLegacyProgress) player.operation.installed.addAll(
            player.wallet.purchasedUpgrades
        );
        if (importLegacyProgress && player.started && player.game.open) player.operation.phase =
            OperationsConfig.OPEN;
        if (!player.game.open) player.operation.phase = OperationsConfig.SETTLEMENT;
        player.operationsMigrated = true;
        initializeWarehouse(player);
        mapper.insertBranch(userId, player.currentBranchId, branchRow(player));
    }

    private void restoreBranch(
        long userId,
        String branchId,
        PlayerStore.PlayerData player,
        BranchRow saved
    ) throws IOException {
        player.game = json.readValue(saved.runtime(), GameState.class);
        player.game.day = saved.dayNumber();
        player.previousStats = player.game.previousStats;
        BranchOperation operation = player.operation;
        operation.phase = saved.phase();
        operation.elapsed = saved.elapsedMs();
        operation.supplyDay = saved.supplyDay();
        for (WarehouseRow row : mapper.findWarehouse(userId, branchId))
            operation.warehouse.put(row.material(), row.amount());
        for (StockRow row : mapper.findStocks(userId, branchId)) {
            var stock = new BranchOperation.Stock();
            stock.level = row.level();
            stock.amount = row.amount();
            stock.capacity = row.capacity();
            operation.devices.put(row.material(), stock);
        }
        operation.installed.addAll(mapper.findEquipment(userId, branchId));
        for (PackageRow row : mapper.findPackages(userId, branchId)) {
            var pack = new BranchOperation.Package();
            pack.material = row.material();
            pack.amount = row.amount();
            pack.x = row.x();
            pack.y = row.y();
            if ("CARRIED".equals(row.location())) operation.carried = pack;
            else operation.ground = pack;
        }
    }

    private void initializeWarehouse(PlayerStore.PlayerData player) {
        if (!"VALLEY_TOWN".equals(player.currentBranchId)) return;
        for (String material : OperationsConfig.BASE.keySet()) {
            var stock = new BranchOperation.Stock();
            stock.capacity = OperationsConfig.BASE.get(material);
            player.operation.devices.put(material, stock);
            player.operation.warehouse.put(material, OperationsConfig.SUPPLY.get(material));
        }
        player.operation.supplyDay = player.game.day;
    }

    public void save(long userId, PlayerStore.PlayerData player) throws IOException {
        String branchId = player.currentBranchId;
        BranchOperation operation = player.operation;
        player.game.previousStats = player.previousStats;
        mapper.saveCoins(userId, player.wallet.coins);
        mapper.saveBranch(userId, branchId, branchRow(player));
        saveInventory(userId, branchId, operation);
        mapper.deletePackages(userId, branchId);
        savePackage(userId, branchId, "CARRIED", operation.carried);
        savePackage(userId, branchId, "GROUND", operation.ground);
        if (!operation.installed.isEmpty()) mapper.addEquipment(
            userId,
            branchId,
            operation.installed
        );
        if (!player.unlockedBranches.isEmpty()) mapper.addBranches(userId, player.unlockedBranches);
        if (!player.wallet.ownedRecipes.isEmpty()) mapper.addRecipes(
            userId,
            player.wallet.ownedRecipes
        );
    }

    private void saveInventory(long userId, String branchId, BranchOperation operation) {
        List<WarehouseRow> warehouse = operation.warehouse
            .entrySet()
            .stream()
            .map(entry -> new WarehouseRow(entry.getKey(), entry.getValue()))
            .toList();
        if (!warehouse.isEmpty()) mapper.saveWarehouse(
            userId,
            branchId,
            warehouse,
            OperationsConfig.WAREHOUSE_CAPACITY
        );
        List<StockRow> stocks = operation.devices
            .entrySet()
            .stream()
            .map(entry -> {
                BranchOperation.Stock stock = entry.getValue();
                return new StockRow(entry.getKey(), stock.level, stock.amount, stock.capacity);
            })
            .toList();
        if (!stocks.isEmpty()) mapper.saveStocks(userId, branchId, stocks);
    }

    private void savePackage(
        long userId,
        String branchId,
        String location,
        BranchOperation.Package pack
    ) {
        if (pack != null) mapper.insertPackage(
            userId,
            branchId,
            new PackageRow(location, pack.material, pack.amount, pack.x, pack.y)
        );
    }

    private BranchRow branchRow(PlayerStore.PlayerData player) throws IOException {
        return new BranchRow(
            json.writeValueAsString(player.game),
            player.game.day,
            player.operation.phase,
            player.operation.elapsed,
            player.operation.supplyDay
        );
    }

    public ReceiptRow findReceipt(long userId, String requestId) {
        return mapper.findReceipt(userId, requestId);
    }

    public void saveReceipt(long userId, String requestId, String signature, String response) {
        mapper.insertReceipt(userId, requestId, signature, response);
    }

    public void recordDay(long userId, String branchId, int day, DayRecord record) {
        mapper.recordDay(userId, branchId, day, record);
    }
}
