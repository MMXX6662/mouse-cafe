package com.mousecafe.service;

import com.mousecafe.config.BusinessEventConfig;
import com.mousecafe.model.Order;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;

@Service
public class OrderService {

    private final RecipeService recipes;

    public OrderService(RecipeService recipes) {
        this.recipes = recipes;
    }

    public Order create(int sequence) {
        return create(sequence, List.of("AMERICANO", "LATTE"));
    }

    public Order create(int sequence, List<String> available) {
        return create(sequence, available, null, true);
    }

    public Order create(int sequence, List<String> available, String eventId, boolean tutorial) {
        String type =
            tutorial && sequence == 1
                ? "AMERICANO"
                : tutorial && sequence == 2
                  ? "LATTE"
                  : choose(available, eventId, ThreadLocalRandom.current().nextDouble());
        int base = switch (type) {
            case "AMERICANO" -> 12;
            case "LATTE" -> 16;
            case "ICED_AMERICANO" -> 18;
            case "ICED_LATTE" -> 22;
            default -> 24;
        };
        Integer patience =
            sequence == 1
                ? null
                : (int) Math.round(60 * BusinessEventConfig.multiplier(eventId, "PATIENCE"));
        int reward = (int) Math.round(base * BusinessEventConfig.multiplier(eventId, "COINS"));
        long now = System.currentTimeMillis();
        return new Order(
            UUID.randomUUID().toString(),
            type,
            recipes.recipe(type),
            patience,
            reward,
            now,
            patience == null ? null : now + patience * 1000L
        );
    }

    public String choose(List<String> available, String event, double unit) {
        double total = available
                .stream()
                .mapToDouble(x -> BusinessEventConfig.weight(event, x))
                .sum(),
            target = unit * total;
        for (String x : available) {
            target -= BusinessEventConfig.weight(event, x);
            if (target < 0) return x;
        }
        return available.getLast();
    }
}
