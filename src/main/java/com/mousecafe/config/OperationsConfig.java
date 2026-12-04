package com.mousecafe.config;

import java.util.Map;

public final class OperationsConfig {

    private OperationsConfig() {}

    public static final String PREPARING = "PREPARING",
        OPEN = "OPEN",
        CLOSING = "CLOSING",
        SETTLEMENT = "SETTLEMENT";
    public static final Map<String, String> MATERIALS = Map.of(
        "coffee",
        "COFFEE_BEANS",
        "water",
        "WATER",
        "caramel",
        "CARAMEL_SYRUP",
        "vanilla",
        "VANILLA_SYRUP"
    );
    public static final Map<String, Integer> BASE = Map.of(
        "COFFEE_BEANS",
        8,
        "WATER",
        10,
        "CARAMEL_SYRUP",
        6,
        "VANILLA_SYRUP",
        6
    );
    public static final Map<String, Integer> INCREMENT = Map.of(
        "COFFEE_BEANS",
        4,
        "WATER",
        5,
        "CARAMEL_SYRUP",
        3,
        "VANILLA_SYRUP",
        3
    );
    public static final Map<String, Integer> SUPPLY = Map.of(
        "COFFEE_BEANS",
        24,
        "WATER",
        30,
        "CARAMEL_SYRUP",
        12,
        "VANILLA_SYRUP",
        12
    );
    public static final long CLOSING_GRACE_MS = 90000;
    public static final int WAREHOUSE_CAPACITY = 100,
        MAX_LEVEL = 5;

    public static int duration(String branch) {
        return Integer.getInteger(
            "mousecafe.duration." + branch,
            branch.equals("VALLEY_TOWN") ? 300 : 150
        );
    }

    public static int capacity(String material, int level) {
        return BASE.get(material) + INCREMENT.get(material) * (level - 1);
    }

    public static int price(int level) {
        return level * 200;
    }
}
