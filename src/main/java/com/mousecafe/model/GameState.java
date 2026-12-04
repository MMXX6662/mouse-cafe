package com.mousecafe.model;

import java.util.LinkedHashMap;
import java.util.Map;

/** Access is synchronized on this session's state by GameService. */
public class GameState {

    public int day = 1;
    public String eventId;
    public long servedMillis, nextOrderAt;
    public long closingDeadline;
    public long operationRevision;
    public DailyBusinessStats previousStats;
    public int waitingLeft;
    public Map<String, Integer> requested = new LinkedHashMap<>();
    public int money;
    public int completed;
    public int failed;
    public int sequence;
    public boolean open = true;
    public final Map<String, Order> orders = new LinkedHashMap<>();
    public DayRecord settlement;
    public long clock = System.currentTimeMillis();
    public final java.util.Set<String> accepted = new java.util.HashSet<>();
    public Map<String, BranchOperation.WorkCup> productionCups = new LinkedHashMap<>();
}
