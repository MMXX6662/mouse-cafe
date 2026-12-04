package com.mousecafe.config;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public record BranchConfig(
    String id,
    String displayName,
    String description,
    String image,
    double mapX,
    double mapY,
    int unlockPrice,
    int coffeeMachineCapacity,
    int milkMachineCapacity,
    int hotWaterMachineCapacity,
    int specialMachineCapacity,
    int aiEmployeeCapacity,
    String sceneId
) {
    private static ResponseStatusException error(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    private static BranchConfig b(
        String id,
        String name,
        double x,
        double y,
        int price,
        int coffee,
        int milk,
        int special,
        int staff
    ) {
        return new BranchConfig(
            id,
            name,
            id.equals("OLD_STREET")
                ? "最初的小店，一切从这里开始。"
                : "新的经营空间，等待你来开店。",
            "/assets/cafe/场景素材/图标/" + name + ".png",
            x,
            y,
            price,
            coffee,
            milk,
            1,
            special,
            staff,
            id.equals("OLD_STREET")
                ? "CAFE"
                : id.equals("VALLEY_TOWN")
                  ? "VALLEY"
                  : "DEVELOPMENT_CAFE"
        );
    }

    public static final List<BranchConfig> ALL = List.of(
        b("OLD_STREET", "老街起点", .14, .78, 0, 1, 1, 2, 1),
        b("VALLEY_TOWN", "山谷小镇", .295, .50, 3000, 2, 1, 3, 1),
        b("SNOW_STATION", "雪山驿站", .303, .20, 8000, 2, 2, 3, 1),
        b("HARBOR", "海港分店", .60, .45, 15000, 3, 2, 4, 2),
        b("ISLAND", "海岛分店", .75, .72, 25000, 3, 2, 5, 2),
        b("EUROPE_FLAGSHIP", "欧洲旗舰店", .88, .25, 50000, 3, 3, 6, 3)
    );

    public static BranchConfig get(String id) {
        return ALL.stream()
            .filter(b -> b.id.equals(id))
            .findFirst()
            .orElseThrow(() -> error(HttpStatus.BAD_REQUEST, "未知分店"));
    }

    public void validate(int coffee, int milk, int water, int special, int employees) {
        if (
            coffee < 0 ||
            milk < 0 ||
            water < 0 ||
            special < 0 ||
            employees < 0 ||
            coffee > coffeeMachineCapacity ||
            milk > milkMachineCapacity ||
            water > hotWaterMachineCapacity ||
            special > specialMachineCapacity ||
            employees > aiEmployeeCapacity
        ) throw error(HttpStatus.BAD_REQUEST, "设备或员工数量超过分店容量");
    }
}
