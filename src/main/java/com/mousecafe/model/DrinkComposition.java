package com.mousecafe.model;

public record DrinkComposition(
    int espressoShots,
    boolean hotWater,
    boolean milk,
    String syrup,
    boolean ice,
    String cupId
) {
    public DrinkComposition {
        syrup = syrup == null ? "NONE" : syrup;
    }

    public DrinkComposition(int espressoShots, boolean hotWater, boolean milk) {
        this(espressoShots, hotWater, milk, "NONE", false, null);
    }

    public DrinkComposition(
        int espressoShots,
        boolean hotWater,
        boolean milk,
        String syrup,
        boolean ice
    ) {
        this(espressoShots, hotWater, milk, syrup, ice, null);
    }
}
