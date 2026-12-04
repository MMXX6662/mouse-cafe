package com.mousecafe.config;

public final class BranchRules {

    private BranchRules() {}

    public static boolean dailyCycle(String branchId) {
        return "VALLEY_TOWN".equals(branchId);
    }
}
