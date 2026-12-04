package com.mousecafe.service;

import com.mousecafe.dto.ServeDrinkResponse;
import com.mousecafe.model.*;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class GameService {

    private final OrderService orders;
    private final RecipeService recipes;

    public GameService(OrderService orders, RecipeService recipes) {
        this.orders = orders;
        this.recipes = recipes;
    }

    public GameState state(HttpSession session) {
        synchronized (session) {
            GameState state = (GameState) session.getAttribute("game");
            if (state == null) {
                state = new GameState();
                session.setAttribute("game", state);
            }
            return state;
        }
    }

    private void ensureOpen(GameState s) {
        if (!s.open) throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "今日已结算，请重新营业"
        );
    }

    private void expire(GameState s) {
        long now = s.clock;
        s.orders.values().removeIf(o -> {
            if (o.expiresAt() != null && now >= o.expiresAt()) {
                s.failed++;
                s.waitingLeft++;
                s.accepted.remove(o.orderId());
                return true;
            }
            return false;
        });
    }

    public Map<String, Object> start(GameState s) {
        synchronized (s) {
            if (!s.open) {
                s.eventId = null;
                s.servedMillis = 0;
                s.waitingLeft = 0;
                s.requested.clear();
                s.nextOrderAt = 0;
                s.day++;
                s.money = 0;
                s.completed = 0;
                s.failed = 0;
                s.sequence = 0;
                s.orders.clear();
                s.accepted.clear();
                s.settlement = null;
                s.open = true;
            }
            expire(s);
            return Map.of(
                "day",
                s.day,
                "money",
                s.money,
                "sequence",
                s.sequence,
                "orders",
                List.copyOf(s.orders.values()),
                "serverTime",
                s.clock,
                "acceptedIds",
                List.copyOf(s.accepted)
            );
        }
    }

    public Order next(GameState s) {
        return next(s, List.of("AMERICANO", "LATTE"));
    }

    public Order next(GameState s, List<String> available) {
        synchronized (s) {
            ensureOpen(s);
            expire(s);
            int capacity = s.sequence < 2 ? 1 : 2;
            if (s.orders.size() >= capacity) throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "请先处理当前订单"
            );
            if (s.clock < s.nextOrderAt) throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "下一位顾客即将到达"
            );
            Order created = orders.create(++s.sequence, available, s.eventId, s.day == 1);
            s.nextOrderAt =
                s.clock +
                Math.round(
                    3000 * com.mousecafe.config.BusinessEventConfig.multiplier(s.eventId, "SPAWN")
                );
            s.requested.merge(created.drinkType(), 1, Integer::sum);
            Order o = new Order(
                created.orderId(),
                created.drinkType(),
                created.requiredComposition(),
                created.patienceSeconds(),
                created.reward(),
                s.clock,
                created.expiresAt() == null ? null : s.clock + created.patienceSeconds() * 1000L
            );
            s.orders.put(o.orderId(), o);
            return o;
        }
    }

    public ServeDrinkResponse serve(GameState s, String id, DrinkComposition drink) {
        synchronized (s) {
            ensureOpen(s);
            Order order = s.orders.get(id);
            if (order == null) throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "订单已完成或不存在"
            );
            if (order.expiresAt() != null && s.clock >= order.expiresAt()) {
                s.orders.remove(id);
                s.accepted.remove(id);
                s.failed++;
                s.waitingLeft++;
                return new ServeDrinkResponse("EXPIRED", 0, s.money);
            }
            if (!recipes.matches(order.requiredComposition(), drink)) return new ServeDrinkResponse(
                "REJECTED",
                0,
                s.money
            );
            s.servedMillis += Math.max(0, s.clock - order.createdAt());
            s.accepted.remove(id);
            s.orders.remove(id);
            s.money += order.reward();
            s.completed++;
            return new ServeDrinkResponse("PERFECT", order.reward(), s.money);
        }
    }

    public DailyBusinessStats stats(GameState s, ShopService.Wallet w) {
        return new DailyBusinessStats(
            s.day,
            s.completed,
            s.failed,
            s.requested.getOrDefault("AMERICANO", 0),
            s.requested.getOrDefault("LATTE", 0),
            s.requested.getOrDefault("CARAMEL_LATTE", 0),
            s.requested
                .entrySet()
                .stream()
                .filter(e -> e.getKey().startsWith("ICED_"))
                .mapToInt(Map.Entry::getValue)
                .sum(),
            s.completed == 0 ? 0 : s.servedMillis / 1000.0 / s.completed,
            s.waitingLeft,
            s.money,
            s.settlement == null
                ? s.completed + s.failed == 0
                    ? 100
                    : (s.completed * 100.0) / (s.completed + s.failed)
                : s.settlement.satisfaction(),
            List.copyOf(w.ownedRecipes),
            List.copyOf(w.purchasedUpgrades)
        );
    }

    public DayRecord end(GameState s) {
        synchronized (s) {
            if (s.settlement != null) return s.settlement;
            expire(s);
            s.failed += s.orders.size();
            s.orders.clear();
            s.accepted.clear();
            s.open = false;
            int total = s.completed + s.failed;
            s.settlement = new DayRecord(
                s.day,
                s.money,
                s.completed,
                s.failed,
                total == 0 ? 0 : Math.round((1000.0 * s.completed) / total) / 10.0
            );
            return s.settlement;
        }
    }
}
