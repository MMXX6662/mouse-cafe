package com.mousecafe.config;

import java.util.List;
import java.util.Map;

public final class LotteryPoolConfig {

    private LotteryPoolConfig() {}

    public record Reward(
        String id,
        String type,
        String displayName,
        String rarity,
        int weight,
        int amount,
        String skinId,
        String previewImage
    ) {}

    private static Reward skin(String id, String name, String rarity, int weight) {
        return new Reward(
            "SKIN_" + id,
            "SKIN",
            name,
            rarity,
            weight,
            1,
            id,
            "/assets/cafe/鼠鼠皮肤/" + name + ".png"
        );
    }

    private static Reward coin(int amount, String rarity, int weight) {
        return new Reward(
            "COIN_" + amount,
            "COIN",
            amount + " 金币",
            rarity,
            weight,
            amount,
            "",
            ""
        );
    }

    private static Reward ticket(int amount, int weight) {
        return new Reward(
            "TICKET_" + amount,
            "TICKET",
            "抽奖券 ×" + amount,
            "BLUE",
            weight,
            amount,
            "",
            "/assets/cafe/商店/摇奖券.png"
        );
    }

    // Weights total 1000. Ticket return expectation: 0.06 per draw.
    public static final List<Reward> REWARDS = List.of(
        skin("CARAMEL", "焦糖学徒", "COMMON", 180),
        skin("FOREST", "森野邮差", "RARE", 130),
        skin("SEA", "海盐水手", "BLUE", 90),
        skin("GILDED", "鎏金首席咖啡师", "EPIC", 40),
        skin("MOON", "星月魔法师", "EXCELLENT", 15),
        skin("RAINBOW", "虹彩流光调饮师", "RAINBOW", 5),
        coin(100, "COMMON", 270),
        coin(300, "RARE", 150),
        coin(500, "BLUE", 55),
        coin(1000, "EPIC", 15),
        ticket(1, 40),
        ticket(2, 10)
    );
    public static final Map<String, Integer> DUPLICATE_COINS = Map.of(
        "COMMON",
        50,
        "RARE",
        100,
        "BLUE",
        180,
        "EPIC",
        300,
        "EXCELLENT",
        500,
        "RAINBOW",
        800
    );

    public static int totalWeight() {
        return REWARDS.stream().mapToInt(Reward::weight).sum();
    }

    public static Reward at(int draw) {
        if (draw < 0 || draw >= totalWeight()) throw new IllegalArgumentException(
            "Invalid weighted draw"
        );
        for (var reward : REWARDS) {
            draw -= reward.weight();
            if (draw < 0) return reward;
        }
        throw new IllegalStateException("Empty reward pool");
    }
}
