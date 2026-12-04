package com.mousecafe.model;

public record DayRecord(
    int day,
    int revenue,
    int completedOrders,
    int failedOrders,
    double satisfaction
) {}
