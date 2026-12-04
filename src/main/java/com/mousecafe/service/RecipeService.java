package com.mousecafe.service;

import com.mousecafe.model.DrinkComposition;
import org.springframework.stereotype.Service;

@Service
public class RecipeService {

    public DrinkComposition recipe(String type) {
        return switch (type) {
            case "AMERICANO" -> new DrinkComposition(1, true, false);
            case "LATTE" -> new DrinkComposition(1, false, true);
            case "CARAMEL_LATTE" -> new DrinkComposition(1, false, true, "CARAMEL", false);
            case "VANILLA_LATTE" -> new DrinkComposition(1, false, true, "VANILLA", false);
            case "ICED_AMERICANO" -> new DrinkComposition(1, true, false, "NONE", true);
            case "ICED_LATTE" -> new DrinkComposition(1, false, true, "NONE", true);
            default -> throw new IllegalArgumentException("Unknown recipe");
        };
    }

    public boolean matches(DrinkComposition required, DrinkComposition actual) {
        return (
            actual != null &&
            required.equals(
                new DrinkComposition(
                    actual.espressoShots(),
                    actual.hotWater(),
                    actual.milk(),
                    actual.syrup(),
                    actual.ice()
                )
            )
        );
    }
}
