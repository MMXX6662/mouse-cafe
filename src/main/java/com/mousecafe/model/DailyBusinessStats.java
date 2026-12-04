package com.mousecafe.model;

import java.util.List;

public record DailyBusinessStats(
    int dayNumber,
    int ordersCompleted,
    int ordersFailed,
    int americanoOrders,
    int latteOrders,
    int caramelLatteOrders,
    int icedDrinkOrders,
    double averageServeTime,
    int customersLeftBecauseOfWaiting,
    int coinsEarned,
    double averageSatisfaction,
    List<String> ownedRecipes,
    List<String> ownedEquipment
) {
    public DailyBusinessStats withInventory(List<String> recipes, List<String> equipment) {
        return new DailyBusinessStats(
            dayNumber,
            ordersCompleted,
            ordersFailed,
            americanoOrders,
            latteOrders,
            caramelLatteOrders,
            icedDrinkOrders,
            averageServeTime,
            customersLeftBecauseOfWaiting,
            coinsEarned,
            averageSatisfaction,
            recipes,
            equipment
        );
    }
}
