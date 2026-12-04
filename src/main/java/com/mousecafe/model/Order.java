package com.mousecafe.model;

public record Order(
    String orderId,
    String drinkType,
    DrinkComposition requiredComposition,
    Integer patienceSeconds,
    int reward,
    long createdAt,
    Long expiresAt
) {}
