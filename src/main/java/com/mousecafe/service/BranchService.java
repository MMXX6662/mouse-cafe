package com.mousecafe.service;

import static com.mousecafe.service.AccountStore.error;

import com.mousecafe.config.BranchConfig;
import jakarta.servlet.http.HttpSession;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class BranchService {

    private final PlayerStore store;

    public BranchService(PlayerStore store) {
        this.store = store;
    }

    private Map<String, Object> state(PlayerStore.PlayerData p) {
        return Map.of(
            "coins",
            p.wallet.coins,
            "unlockedBranches",
            List.copyOf(p.unlockedBranches),
            "currentBranchId",
            p.currentBranchId,
            "introStoryPlayed",
            p.introStoryPlayed,
            "branches",
            BranchConfig.ALL
        );
    }

    public Object state(HttpSession s) {
        return store.execute(s, this::state);
    }

    public Object unlock(HttpSession s, String id) {
        var b = BranchConfig.get(id);
        return store.execute(s, p -> {
            if (!p.unlockedBranches.contains(id)) {
                if (p.wallet.coins < b.unlockPrice()) throw error(HttpStatus.CONFLICT, "金币不足");
                p.wallet.coins -= b.unlockPrice();
                p.unlockedBranches.add(id);
            }
            return state(p);
        });
    }

    public Object enter(HttpSession s, String id) {
        var b = BranchConfig.get(id);
        return store.execute(s, p -> {
            if (!p.unlockedBranches.contains(id)) throw error(HttpStatus.FORBIDDEN, "分店尚未解锁");
            if (!p.runId.isBlank() && System.currentTimeMillis() - p.lastSeen < 15000) throw error(
                HttpStatus.CONFLICT,
                "请先结束当前营业，再选择分店"
            );
            b.validate(1, 1, 1, 0, 0);
            store.switchBranch(p, id);
            p.runId = "";
            p.sessionId = "";
            p.paused = true;
            p.started = false;
            return state(p);
        });
    }

    public Object validate(
        HttpSession s,
        String id,
        int coffee,
        int milk,
        int water,
        int special,
        int staff
    ) {
        return store.execute(s, p -> {
            if (!p.unlockedBranches.contains(id)) throw error(HttpStatus.FORBIDDEN, "分店尚未解锁");
            BranchConfig.get(id).validate(coffee, milk, water, special, staff);
            return Map.of("valid", true);
        });
    }
}
