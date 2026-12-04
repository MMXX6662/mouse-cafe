package com.mousecafe.service;

import static com.mousecafe.config.ApiSessionGuard.owner;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.mapper.ProgressMapper;
import com.mousecafe.model.*;
import com.mousecafe.persistence.PersistenceRows.ReceiptRow;
import jakarta.servlet.http.HttpSession;
import java.util.function.Function;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** One SQL row lock serializes a user's game and shop, including concurrent browser sessions. */
@Service
public class PlayerStore {

    public static class PlayerData {

        public ShopService.Wallet wallet = new ShopService.Wallet();
        public GameState game = new GameState();
        public DailyBusinessStats previousStats;
        public boolean storyViewed,
            paused = true,
            started;
        public boolean introStoryPlayed;
        public java.util.Set<String> unlockedBranches = new java.util.LinkedHashSet<>(
            java.util.List.of("OLD_STREET")
        );
        public String currentBranchId = "OLD_STREET";
        public String runId = "",
            sessionId = "";
        public long lastSeen;
        public boolean operationsMigrated;

        @com.fasterxml.jackson.annotation.JsonIgnore
        public BranchOperation operation;
    }

    private final ProgressMapper progress;
    final ObjectMapper json;
    private final TransactionTemplate tx;
    private final OperationRepository operations;

    public PlayerStore(
        ProgressMapper progress,
        OperationRepository operations,
        PlatformTransactionManager transactionManager,
        ObjectMapper json
    ) {
        this.progress = progress;
        this.json = json;
        this.operations = operations;
        tx = new TransactionTemplate(transactionManager);
    }

    public <T> T execute(HttpSession session, Function<PlayerData, T> action) {
        long userId = owner(session);
        return tx.execute(status -> {
            try {
                // Acquire an exclusive lock immediately; INSERT IGNORE followed by FOR UPDATE
                // upgrades shared locks and can deadlock when two tabs act at the same time.
                progress.ensureAndLock(userId, json.writeValueAsString(new PlayerData()));
                String payload = progress.lockPayload(userId);
                var player = json.readValue(payload, PlayerData.class);
                player.introStoryPlayed |= player.storyViewed;
                player.wallet.user = userId;
                operations.load(userId, player);
                session.setAttribute("wallet", player.wallet);
                T result = action.apply(player);
                operations.save(userId, player);
                progress.save(userId, json.writeValueAsString(player));
                return result;
            } catch (java.io.IOException e) {
                throw new IllegalStateException("经营数据读取失败", e);
            }
        });
    }

    public void switchBranch(PlayerData player, String branch) {
        try {
            operations.save(player.wallet.user, player);
            player.currentBranchId = branch;
            operations.load(player.wallet.user, player);
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
    }

    ReceiptRow findReceipt(long userId, String requestId) {
        return operations.findReceipt(userId, requestId);
    }

    void saveReceipt(long userId, String requestId, String signature, String response) {
        operations.saveReceipt(userId, requestId, signature, response);
    }

    void recordDay(long userId, String branchId, int day, DayRecord record) {
        operations.recordDay(userId, branchId, day, record);
    }
}
