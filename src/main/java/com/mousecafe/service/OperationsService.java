package com.mousecafe.service;

import static com.mousecafe.config.BranchRules.dailyCycle;
import static com.mousecafe.config.OperationsConfig.*;
import static com.mousecafe.service.AccountStore.error;

import com.mousecafe.model.*;
import jakarta.servlet.http.HttpSession;
import java.util.*;
import java.util.function.Supplier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class OperationsService {

    private final PlayerStore store;
    private final GameService game;

    public OperationsService(PlayerStore store, GameService game) {
        this.store = store;
        this.game = game;
    }

    public void require(PlayerStore.PlayerData p, HttpSession s, String id) {
        if (
            id == null || id.isBlank() || !id.equals(p.runId) || !s.getId().equals(p.sessionId)
        ) throw error(HttpStatus.CONFLICT, "营业会话已失效，请重新进入游戏");
        long now = System.currentTimeMillis(),
            gap = Math.max(0, now - p.lastSeen);
        if (!p.paused && p.started && p.game.open) {
            if (gap <= 2000) {
                p.game.clock += gap;
                if (
                    dailyCycle(p.currentBranchId) && OPEN.equals(p.operation.phase)
                ) p.operation.elapsed += gap;
            } else p.paused = true;
        }
        p.lastSeen = now;
        p.game.operationRevision++;
        tick(p);
    }

    public void tick(PlayerStore.PlayerData p) {
        if (!dailyCycle(p.currentBranchId)) return;
        var o = p.operation;
        var g = p.game;
        if (OPEN.equals(o.phase) && o.elapsed >= duration(p.currentBranchId) * 1000L) {
            o.phase = CLOSING;
            o.closingAt = g.clock + CLOSING_GRACE_MS;
            g.closingDeadline = o.closingAt;
            g.orders.values().removeIf(order -> {
                if (!g.accepted.contains(order.orderId())) {
                    g.failed++;
                    return true;
                }
                return false;
            });
        }
        if (CLOSING.equals(o.phase)) {
            g.orders.values().removeIf(order -> {
                if (
                    (order.expiresAt() != null && g.clock >= order.expiresAt()) ||
                    g.clock >= g.closingDeadline
                ) {
                    g.failed++;
                    g.accepted.remove(order.orderId());
                    return true;
                }
                return false;
            });
            if (g.orders.isEmpty()) {
                game.end(g);
                p.previousStats = game.stats(g, p.wallet);
                o.phase = SETTLEMENT;
            }
        }
    }

    public Map<String, Object> state(PlayerStore.PlayerData p) {
        var result = new LinkedHashMap<String, Object>();
        result.put("phase", dailyCycle(p.currentBranchId) ? p.operation.phase : "CONTINUOUS");
        result.put("dailyCycle", dailyCycle(p.currentBranchId));
        result.put(
            "remainingSeconds",
            dailyCycle(p.currentBranchId)
                ? Math.max(0, duration(p.currentBranchId) - p.operation.elapsed / 1000)
                : 0
        );
        result.put("revision", p.game.operationRevision);
        result.put("day", p.game.day);
        result.put("coins", p.wallet.coins);
        result.put("branchId", p.currentBranchId);
        result.put("warehouse", p.operation.warehouse);
        result.put("devices", p.operation.devices);
        result.put("carried", p.operation.carried);
        result.put("ground", p.operation.ground);
        result.put("installedUpgrades", p.operation.installed);
        result.put("serverTime", p.game.clock);
        result.put("paused", p.paused);
        result.put("acceptedIds", p.game.accepted);
        result.put("orders", p.game.orders.values());
        result.put("money", p.game.money);
        result.put("sequence", p.game.sequence);
        result.put("maxLevel", MAX_LEVEL);
        result.put("upgradeBasePrice", price(1));
        result.put("increments", INCREMENT);
        result.put("warehouseCapacity", WAREHOUSE_CAPACITY);
        result.put("cups", p.operation.cups);
        return result;
    }

    public Object snapshot(HttpSession s, String run) {
        return store.execute(s, p -> {
            require(p, s, run);
            return state(p);
        });
    }

    public Object openBusiness(HttpSession s, String run) {
        return store.execute(s, p -> {
            require(p, s, run);
            if (!dailyCycle(p.currentBranchId)) throw error(
                HttpStatus.CONFLICT,
                "老街无需开业，进入后即可接单"
            );
            if (PREPARING.equals(p.operation.phase)) {
                p.operation.phase = OPEN;
                p.operation.elapsed = 0;
                p.paused = false;
            }
            return state(p);
        });
    }

    private Object once(
        PlayerStore.PlayerData p,
        String id,
        String signature,
        Supplier<Object> action
    ) {
        if (id == null || !id.matches("[a-zA-Z0-9-]{8,64}")) throw error(
            HttpStatus.BAD_REQUEST,
            "请求编号无效"
        );
        var receipt = store.findReceipt(p.wallet.user, id);
        try {
            if (receipt != null) {
                if (!signature.equals(receipt.signature())) throw error(
                    HttpStatus.CONFLICT,
                    "请求编号已用于其他操作"
                );
                return store.json.readValue(receipt.response(), Object.class);
            }
            Object result = action.get();
            store.saveReceipt(p.wallet.user, id, signature, store.json.writeValueAsString(result));
            return result;
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
    }

    public record Transfer(String requestId, String action, String material, double x, double y) {}

    public Object transfer(HttpSession s, String run, Transfer t) {
        return store.execute(s, p -> {
            require(p, s, run);
            return once(
                p,
                t.requestId(),
                p.currentBranchId + ":" + t.action() + ":" + t.material(),
                () -> {
                    if (!p.currentBranchId.equals("VALLEY_TOWN")) throw error(
                        HttpStatus.CONFLICT,
                        "老街无需补货"
                    );
                    var o = p.operation;
                    if (SETTLEMENT.equals(o.phase)) throw error(
                        HttpStatus.CONFLICT,
                        "请先确认每日结算"
                    );
                    var material = t.material();
                    if (
                        t.action() == null ||
                        !Set.of("WITHDRAW", "REFILL", "DROP", "PICKUP", "UPGRADE").contains(
                            t.action()
                        )
                    ) throw error(HttpStatus.BAD_REQUEST, "未知操作");
                    if (
                        !Set.of("DROP", "PICKUP").contains(t.action()) &&
                        (material == null || !BASE.containsKey(material))
                    ) throw error(HttpStatus.BAD_REQUEST, "未知原料");
                    switch (t.action()) {
                        case "WITHDRAW" -> {
                            if (o.carried != null) throw error(
                                HttpStatus.CONFLICT,
                                "只能携带一种原料"
                            );
                            int need =
                                o.devices.get(material).capacity - o.devices.get(material).amount;
                            int amount = Math.min(need, o.warehouse.get(material));
                            if (amount <= 0) throw error(HttpStatus.CONFLICT, "设备已满或仓库缺料");
                            o.carried = new BranchOperation.Package();
                            o.carried.material = material;
                            o.carried.amount = amount;
                            o.warehouse.put(material, o.warehouse.get(material) - amount);
                        }
                        case "REFILL" -> {
                            if (
                                o.carried == null || !o.carried.material.equals(material)
                            ) throw error(HttpStatus.CONFLICT, "携带原料与设备不匹配");
                            var stock = o.devices.get(material);
                            int amount = Math.min(stock.capacity - stock.amount, o.carried.amount);
                            if (amount <= 0) throw error(HttpStatus.CONFLICT, "设备原料已满");
                            stock.amount += amount;
                            o.carried.amount -= amount;
                            if (o.carried.amount == 0) o.carried = null;
                        }
                        case "DROP" -> {
                            if (o.carried == null || o.ground != null) throw error(
                                HttpStatus.CONFLICT,
                                "没有携带原料或地面已有原料包"
                            );
                            if (
                                !Double.isFinite(t.x()) ||
                                !Double.isFinite(t.y()) ||
                                t.x() < 55 ||
                                t.x() > 1220 ||
                                (Math.abs(t.y() - 560) > 3 &&
                                    !(t.x() >= 110 && Math.abs(t.y() - 235) <= 3))
                            ) throw error(HttpStatus.CONFLICT, "请在平整可达的地面放下原料");
                            double x = t.x();
                            o.ground = o.carried;
                            o.ground.x = x;
                            o.ground.y = t.y();
                            o.carried = null;
                        }
                        case "PICKUP" -> {
                            if (o.ground == null || o.carried != null) throw error(
                                HttpStatus.CONFLICT,
                                "无法拾取原料包"
                            );
                            o.carried = o.ground;
                            o.ground = null;
                        }
                        case "UPGRADE" -> {
                            if (!PREPARING.equals(o.phase)) throw error(
                                HttpStatus.CONFLICT,
                                "仅营业前可以升级容量"
                            );
                            var stock = o.devices.get(material);
                            if (stock.level >= MAX_LEVEL) throw error(
                                HttpStatus.CONFLICT,
                                "已达最高等级"
                            );
                            int cost = price(stock.level);
                            if (p.wallet.coins < cost) throw error(HttpStatus.CONFLICT, "金币不足");
                            p.wallet.coins -= cost;
                            stock.level++;
                            stock.capacity = capacity(material, stock.level);
                        }
                        default -> throw error(HttpStatus.BAD_REQUEST, "未知操作");
                    }
                    return state(p);
                }
            );
        });
    }

    public Object install(HttpSession s, String id) {
        return store.execute(s, p -> {
            if (dailyCycle(p.currentBranchId) && !PREPARING.equals(p.operation.phase)) throw error(
                HttpStatus.CONFLICT,
                "仅营业前可以安装设备"
            );
            if (!p.wallet.purchasedUpgrades.contains(id)) throw error(
                HttpStatus.FORBIDDEN,
                "尚未拥有该设备"
            );
            var item = com.mousecafe.config.ShopItemConfig.find(id);
            if (item == null || !item.category().equals("EQUIPMENT")) throw error(
                HttpStatus.BAD_REQUEST,
                "不是可安装设备"
            );
            p.operation.installed.add(id);
            return state(p);
        });
    }

    public record Production(
        String requestId,
        String cupId,
        String machine,
        int slot,
        String owner
    ) {}

    public Object cup(HttpSession s, String run, Production body) {
        return store.execute(s, p -> {
            require(p, s, run);
            return once(p, body.requestId(), p.currentBranchId + ":CUP:" + body.owner(), () -> {
                playable(p);
                String owner = body.owner() == null ? "PLAYER" : body.owner();
                if (!Set.of("PLAYER", "ROBOT_01").contains(owner)) throw error(
                    HttpStatus.BAD_REQUEST,
                    "无效操作者"
                );
                if (
                    p.operation.cups
                        .values()
                        .stream()
                        .anyMatch(c -> owner.equals(c.owner))
                ) throw error(HttpStatus.CONFLICT, "请先使用或丢弃已有杯子");
                String id = UUID.randomUUID().toString();
                var c = new BranchOperation.WorkCup();
                c.owner = owner;
                p.operation.cups.put(id, c);
                return Map.of("cupId", id);
            });
        });
    }

    public Object process(HttpSession s, String run, Production body, String action) {
        return store.execute(s, p -> {
            require(p, s, run);
            return once(
                p,
                body.requestId(),
                p.currentBranchId +
                    ":" +
                    action +
                    ":" +
                    body.cupId() +
                    ":" +
                    body.machine() +
                    ":" +
                    body.slot(),
                () -> {
                    if (action.equals("TRASH")) {
                        p.operation.cups.remove(body.cupId());
                        return state(p);
                    }
                    var c = p.operation.cups.get(body.cupId());
                    if (c == null) throw error(HttpStatus.CONFLICT, "杯子不存在或已交付");
                    playable(p);
                    if (action.equals("COLLECT")) {
                        if (!c.working || p.game.clock < c.readyAt) throw error(
                            HttpStatus.CONFLICT,
                            "设备尚未完成"
                        );
                        c.working = false;
                        apply(c, c.machine);
                        return Map.of("cupId", body.cupId(), "composition", c.composition());
                    }
                    if (c.working) throw error(HttpStatus.CONFLICT, "杯子正在加工");
                    String machine = body.machine();
                    if (
                        !Set.of("coffee", "water", "milk", "caramel", "vanilla", "ice").contains(
                            machine
                        )
                    ) throw error(HttpStatus.BAD_REQUEST, "设备无效");
                    if (
                        (Set.of("caramel", "vanilla").contains(machine) &&
                            !p.operation.installed.contains("SYRUP")) ||
                        (machine.equals("ice") && !p.operation.installed.contains("ICE"))
                    ) throw error(HttpStatus.CONFLICT, "当前分店缺少设备");
                    int slots =
                        machine.equals("coffee") && p.operation.installed.contains("DOUBLE_COFFEE")
                            ? 2
                            : 1;
                    if (body.slot() < 0 || body.slot() >= slots) throw error(
                        HttpStatus.BAD_REQUEST,
                        "无效机头"
                    );
                    if (
                        p.operation.cups
                            .values()
                            .stream()
                            .anyMatch(
                                x -> x.working && machine.equals(x.machine) && x.slot == body.slot()
                            )
                    ) throw error(HttpStatus.CONFLICT, "设备已被占用");
                    if (
                        (machine.equals("coffee") && c.espressoShots > 0) ||
                        (machine.equals("water") && c.hotWater) ||
                        (machine.equals("milk") && c.milk) ||
                        (Set.of("caramel", "vanilla").contains(machine) && !c.syrup.equals("NONE"))
                    ) throw error(HttpStatus.CONFLICT, "杯中已添加该原料");
                    String material = MATERIALS.get(machine);
                    if (p.currentBranchId.equals("VALLEY_TOWN") && material != null) {
                        var stock = p.operation.devices.get(material);
                        if (stock.amount <= 0) throw error(
                            HttpStatus.CONFLICT,
                            "设备缺料，请先补货"
                        );
                        stock.amount--;
                    }
                    c.machine = machine;
                    c.slot = body.slot();
                    c.working = true;
                    c.readyAt = p.game.clock + processingMillis(p, machine);
                    return Map.of("readyAt", c.readyAt, "operation", state(p));
                }
            );
        });
    }

    private long processingMillis(PlayerStore.PlayerData p, String machine) {
        var ids = p.operation.installed;
        return switch (machine) {
            case "coffee" -> ids.contains("DOUBLE_COFFEE")
                ? 1600
                : ids.contains("COFFEE_UPGRADE")
                  ? 2200
                  : 3000;
            case "water" -> ids.contains("WATER_UPGRADE") ? 800 : 1200;
            case "milk" -> ids.contains("MILK_UPGRADE") ? 1300 : 2000;
            default -> 1;
        };
    }

    private void apply(BranchOperation.WorkCup c, String machine) {
        switch (machine) {
            case "coffee" -> c.espressoShots = 1;
            case "water" -> c.hotWater = true;
            case "milk" -> c.milk = true;
            case "caramel" -> c.syrup = "CARAMEL";
            case "vanilla" -> c.syrup = "VANILLA";
            case "ice" -> c.ice = true;
        }
    }

    private void playable(PlayerStore.PlayerData p) {
        if (
            p.paused ||
            !p.started ||
            (dailyCycle(p.currentBranchId) && !Set.of(OPEN, CLOSING).contains(p.operation.phase))
        ) throw error(HttpStatus.CONFLICT, "尚未开业或营业已暂停");
    }

    public Object confirm(HttpSession s, String run, int day) {
        return store.execute(s, p -> {
            require(p, s, run);
            if (!dailyCycle(p.currentBranchId)) throw error(
                HttpStatus.CONFLICT,
                "老街不使用每日结算"
            );
            if (p.game.day > day) return state(p);
            if (!SETTLEMENT.equals(p.operation.phase) || p.game.day != day) throw error(
                HttpStatus.CONFLICT,
                "尚未完成打烊清场"
            );
            var r = p.game.settlement;
            store.recordDay(p.wallet.user, p.currentBranchId, day, r);
            game.start(p.game);
            p.game.productionCups.clear();
            p.operation.phase = PREPARING;
            p.operation.elapsed = 0;
            p.paused = false;
            if (p.currentBranchId.equals("VALLEY_TOWN") && p.operation.supplyDay < p.game.day) {
                p.operation.warehouse.replaceAll((m, n) ->
                    Math.min(WAREHOUSE_CAPACITY, n + SUPPLY.get(m))
                );
                p.operation.supplyDay = p.game.day;
            }
            return state(p);
        });
    }
}
