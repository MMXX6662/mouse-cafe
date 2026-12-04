package com.mousecafe.service;

import static com.mousecafe.config.ApiSessionGuard.owner;
import static com.mousecafe.config.BranchRules.dailyCycle;
import static com.mousecafe.service.AccountStore.error;

import com.mousecafe.dto.ServeDrinkResponse;
import com.mousecafe.model.*;
import jakarta.servlet.http.HttpSession;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class RunService {

    private final GameService game;
    private final PlayerStore store;
    private final BusinessEventStore events;
    private final OperationsService operations;

    public RunService(GameService game, PlayerStore store, BusinessEventStore events) {
        this.game = game;
        this.store = store;
        this.events = events;
        operations = new OperationsService(store, game);
    }

    private void require(PlayerStore.PlayerData p, HttpSession s, String id) {
        operations.require(p, s, id);
    }

    public Object open(HttpSession s, int ignored) {
        return store.execute(s, p -> {
            if (!p.unlockedBranches.contains(p.currentBranchId)) throw error(
                HttpStatus.FORBIDDEN,
                "分店尚未解锁"
            );
            if (!p.runId.isBlank() && System.currentTimeMillis() - p.lastSeen < 15000) throw error(
                HttpStatus.CONFLICT,
                "游戏已在另一个页面打开，请关闭该页面，或等待15秒再进入"
            );
            p.runId = UUID.randomUUID().toString();
            p.sessionId = s.getId();
            p.lastSeen = System.currentTimeMillis();
            p.paused = true;
            return Map.of("runId", p.runId);
        });
    }

    public Object start(HttpSession s, String id) {
        return store.execute(s, p -> {
            require(p, s, id);
            if (!dailyCycle(p.currentBranchId) && !p.game.open) game.start(p.game);
            int day = p.game.day;
            var eventWallet = new ShopService.Wallet();
            eventWallet.ownedRecipes = p.wallet.ownedRecipes;
            eventWallet.purchasedUpgrades = p.operation.installed;
            BusinessEventStore.Selection event =
                events != null &&
                (dailyCycle(p.currentBranchId) || (day > 1 && p.previousStats != null))
                    ? events.getOrCreate(
                          owner(s),
                          day,
                          (p.previousStats != null
                              ? p.previousStats
                              : game.stats(p.game, p.wallet)
                          ).withInventory(
                              List.copyOf(p.wallet.ownedRecipes),
                              List.copyOf(p.operation.installed)
                          ),
                          eventWallet,
                          p.currentBranchId
                      )
                    : null;
            var data = new HashMap<String, Object>(operations.state(p));
            p.game.eventId = event == null ? null : event.event().id();
            p.started = true;
            p.paused =
                event != null && !Set.of("CLOSING", "SETTLEMENT").contains(p.operation.phase);
            p.lastSeen = System.currentTimeMillis();
            data.put("paused", p.paused);
            data.put(
                "spawnIntervalMs",
                Math.round(
                    3000 *
                        com.mousecafe.config.BusinessEventConfig.multiplier(p.game.eventId, "SPAWN")
                )
            );
            if (event != null) data.put("businessEvent", event);
            data.put("operation", operations.state(p));
            return data;
        });
    }

    public Object heartbeat(HttpSession s, String id) {
        return store.execute(s, p -> {
            require(p, s, id);
            return Map.of(
                "serverTime",
                p.game.clock,
                "paused",
                p.paused,
                "operation",
                operations.state(p)
            );
        });
    }

    public Object pause(HttpSession s, String id, boolean paused) {
        return store.execute(s, p -> {
            require(p, s, id);
            p.paused = paused;
            return Map.of("serverTime", p.game.clock, "paused", paused);
        });
    }

    private void playable(PlayerStore.PlayerData p) {
        if (
            p.paused ||
            !p.started ||
            (dailyCycle(p.currentBranchId) &&
                !Set.of("OPEN", "CLOSING").contains(p.operation.phase))
        ) throw error(HttpStatus.CONFLICT, "当前营业已暂停");
    }

    public Order next(HttpSession s, String id) {
        return store.execute(s, p -> {
            require(p, s, id);
            playable(p);
            if (dailyCycle(p.currentBranchId) && !p.operation.phase.equals("OPEN")) throw error(
                HttpStatus.CONFLICT,
                "已打烊，不再生成新订单"
            );
            var w = new ShopService.Wallet();
            w.ownedRecipes = p.wallet.ownedRecipes;
            w.purchasedUpgrades = p.operation.installed;
            return game.next(p.game, ShopService.availableRecipes(w));
        });
    }

    public Object accept(HttpSession s, String id, String order) {
        return store.execute(s, p -> {
            require(p, s, id);
            playable(p);
            if (dailyCycle(p.currentBranchId) && !p.operation.phase.equals("OPEN")) throw error(
                HttpStatus.CONFLICT,
                "已打烊，不再接受新订单"
            );
            Order o = p.game.orders.get(order);
            if (o == null || (o.expiresAt() != null && p.game.clock >= o.expiresAt())) throw error(
                HttpStatus.CONFLICT,
                "订单已超时或不存在"
            );
            p.game.accepted.add(order);
            return Map.of("ok", true);
        });
    }

    public ServeDrinkResponse serve(
        HttpSession s,
        String id,
        String order,
        DrinkComposition drink
    ) {
        return store.execute(s, p -> {
            require(p, s, id);
            playable(p);
            if (!p.game.accepted.contains(order)) throw error(
                HttpStatus.CONFLICT,
                "未接单，请先空手接单"
            );
            var cup = p.operation.cups.get(drink.cupId());
            if (
                p.currentBranchId.equals("VALLEY_TOWN") && (cup == null || cup.working)
            ) throw error(HttpStatus.CONFLICT, "请交付实际制作完成的饮品");
            var response = game.serve(
                p.game,
                order,
                p.currentBranchId.equals("VALLEY_TOWN") ? cup.composition() : drink
            );
            if ("PERFECT".equals(response.result())) p.wallet.coins += response.reward();
            if (
                "PERFECT".equals(response.result()) && drink.cupId() != null
            ) p.operation.cups.remove(drink.cupId());
            operations.tick(p);
            return response;
        });
    }

    public Object settle(HttpSession s, String id) {
        return store.execute(s, p -> {
            require(p, s, id);
            if (!dailyCycle(p.currentBranchId)) throw error(
                HttpStatus.CONFLICT,
                "老街持续经营，无需日结"
            );
            if (!p.operation.phase.equals("SETTLEMENT")) throw error(
                HttpStatus.CONFLICT,
                "营业时间结束并清场后才能结算"
            );
            DayRecord record = p.game.settlement;
            p.previousStats = game.stats(p.game, p.wallet);
            p.paused = true;
            return Map.of("record", record, "coins", p.wallet.coins);
        });
    }

    public Object release(HttpSession s, String id) {
        return store.execute(s, p -> {
            require(p, s, id);
            p.runId = "";
            p.sessionId = "";
            p.paused = true;
            return Map.of("ok", true);
        });
    }
}
