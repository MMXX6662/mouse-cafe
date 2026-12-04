package com.mousecafe.dto;

import com.mousecafe.model.DrinkComposition;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ServeDrinkRequest(
    @NotNull @Min(0) @Max(1) Integer espressoShots,
    @NotNull Boolean hotWater,
    @NotNull Boolean milk,
    @jakarta.validation.constraints.Pattern(regexp = "NONE|CARAMEL|VANILLA") String syrup,
    Boolean ice,
    String cupId
) {
    public DrinkComposition composition() {
        return new DrinkComposition(
            espressoShots,
            hotWater,
            milk,
            syrup,
            Boolean.TRUE.equals(ice),
            cupId
        );
    }
}
