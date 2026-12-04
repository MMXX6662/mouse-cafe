package com.mousecafe.model;

public record BusinessEvent(
    String id,
    String displayName,
    String description,
    String effectType,
    String target,
    double value,
    int durationDays
) {}
