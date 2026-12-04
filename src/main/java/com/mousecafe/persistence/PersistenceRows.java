package com.mousecafe.persistence;

/** Database rows; gameplay objects are assembled by the repositories. */
public final class PersistenceRows {

    private PersistenceRows() {}

    public record AccountRow(long id, String username, String passwordHash) {}

    public record BranchRow(
        String runtime,
        int dayNumber,
        String phase,
        long elapsedMs,
        int supplyDay
    ) {}

    public record WarehouseRow(String material, int amount) {}

    public record StockRow(String material, int level, int amount, int capacity) {}

    public record PackageRow(String location, String material, int amount, double x, double y) {}

    public record ReceiptRow(String signature, String response) {}

    public record EventRow(String eventId, String reason, boolean fallbackUsed) {}
}
