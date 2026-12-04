package com.mousecafe.config;

import com.mousecafe.model.BusinessEvent;
import java.util.*;

public final class BusinessEventConfig {

    public static final List<BusinessEvent> EVENTS = List.of(
        new BusinessEvent(
            "BUSY_HOUR",
            "忙碌时段",
            "今天路过咖啡店的客人似乎比平时多。",
            "SPAWN",
            "",
            .85,
            1
        ),
        new BusinessEvent(
            "PATIENT_CUSTOMERS",
            "悠闲午后",
            "今天的客人似乎都不太赶时间。",
            "PATIENCE",
            "",
            1.20,
            1
        ),
        new BusinessEvent(
            "BONUS_TIPS",
            "好心情日",
            "今天满意的客人似乎格外大方。",
            "COINS",
            "",
            1.15,
            1
        ),
        new BusinessEvent(
            "AMERICANO_RUSH",
            "美式热潮",
            "今天的美式订单可能会更多。",
            "WEIGHT",
            "AMERICANO",
            1.5,
            1
        ),
        new BusinessEvent(
            "LATTE_RUSH",
            "拿铁热潮",
            "今天的拿铁订单可能会更多。",
            "WEIGHT",
            "LATTE",
            1.5,
            1
        ),
        new BusinessEvent(
            "CARAMEL_DAY",
            "焦糖风味日",
            "今天的焦糖拿铁订单可能会更多。",
            "WEIGHT",
            "CARAMEL_LATTE",
            1.5,
            1
        ),
        new BusinessEvent(
            "ICED_DRINK_DAY",
            "冰饮日",
            "今天已解锁的冰饮订单可能会更多。",
            "WEIGHT",
            "ICED",
            1.5,
            1
        )
    );

    public static BusinessEvent find(String id) {
        return EVENTS.stream()
            .filter(e -> e.id().equals(id))
            .findFirst()
            .orElse(null);
    }

    public static double multiplier(String id, String effect) {
        var e = find(id);
        return e != null && e.effectType().equals(effect) ? e.value() : 1;
    }

    public static double weight(String id, String recipe) {
        var e = find(id);
        return e != null &&
            e.effectType().equals("WEIGHT") &&
            (e.target().equals(recipe) || (e.target().equals("ICED") && recipe.startsWith("ICED_")))
            ? e.value()
            : 1;
    }

    private BusinessEventConfig() {}
}
