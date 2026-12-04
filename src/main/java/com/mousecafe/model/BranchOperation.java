package com.mousecafe.model;

import com.mousecafe.config.OperationsConfig;
import java.util.*;

public class BranchOperation {

    public String phase = OperationsConfig.PREPARING;
    public long elapsed, closingAt;
    public int supplyDay;
    public Map<String, Integer> warehouse = new LinkedHashMap<>();
    public Map<String, Stock> devices = new LinkedHashMap<>();
    public Set<String> installed = new LinkedHashSet<>();
    public Package carried, ground;
    public Map<String, WorkCup> cups = new LinkedHashMap<>();

    public static class Stock {

        public int level = 1,
            amount;
        public int capacity;
    }

    public static class Package {

        public String material;
        public int amount;
        public double x, y;
    }

    public static class WorkCup {

        public String owner, machine;
        public int slot, espressoShots;
        public boolean hotWater, milk, ice;
        public String syrup = "NONE";
        public long readyAt;
        public boolean working;

        public DrinkComposition composition() {
            return new DrinkComposition(espressoShots, hotWater, milk, syrup, ice);
        }
    }
}
