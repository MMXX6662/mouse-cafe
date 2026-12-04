import { recipes } from "../game/RecipeConfig.js";
export class RecipeTaskPlanner {
    plan(order, cup = null) {
        if (!recipes[order.drinkType] || !["AMERICANO", "LATTE"].includes(order.drinkType))
            return null;
        const c = order.requiredComposition || {
            espressoShots: 1,
            hotWater: order.drinkType === "AMERICANO",
            milk: order.drinkType === "LATTE",
        };
        const steps = [];
        if (!cup) steps.push({ action: "GET_CUP", machineType: "cups" });
        if (!cup?.espressoShots && c.espressoShots)
            steps.push({ action: "BREW_ESPRESSO", machineType: "coffee" });
        if (!cup?.hotWater && c.hotWater)
            steps.push({ action: "ADD_HOT_WATER", machineType: "water" });
        if (!cup?.milk && c.milk) steps.push({ action: "ADD_MILK", machineType: "milk" });
        steps.push({ action: "DELIVER", machineType: "window" });
        return steps;
    }
}
