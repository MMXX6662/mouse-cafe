package com.mousecafe.service;

import static com.mousecafe.config.ApiSessionGuard.owner;
import static com.mousecafe.service.AccountStore.error;

import com.mousecafe.config.LotteryPoolConfig;
import com.mousecafe.config.ShopItemConfig;
import jakarta.servlet.http.HttpSession;
import java.security.SecureRandom;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class ShopService {

    public record Skin(
        String id,
        String displayName,
        String rarity,
        String cupSkinId,
        String effectType
    ) {}

    public static final List<Skin> SKINS = List.of(
        new Skin("CARAMEL", "焦糖学徒", "COMMON", null, "NONE"),
        new Skin("FOREST", "森野邮差", "RARE", null, "NONE"),
        new Skin("SEA", "海盐水手", "BLUE", null, "NONE"),
        new Skin("GILDED", "鎏金首席咖啡师", "EPIC", "GILDED_CUP", "NONE"),
        new Skin("MOON", "星月魔法师", "EXCELLENT", "STAR_MOON_CUP", "NONE"),
        new Skin("RAINBOW", "虹彩流光调饮师", "RAINBOW", "RAINBOW_FLOW_CUP", "RAINBOW_FLOW")
    );

    public static class Wallet {

        public long user, coins;
        public int lotteryTickets = 0;
        public Set<String> purchasedUpgrades = new LinkedHashSet<>();
        public Set<String> ownedRecipes = new LinkedHashSet<>(List.of("AMERICANO", "LATTE"));
        public Map<String, String> purchases = new LinkedHashMap<>();
        public String equippedSkinId = "DEFAULT";
        public Set<String> ownedSkins = new LinkedHashSet<>();
        public Map<String, Map<String, Object>> rolls = new LinkedHashMap<>();
        public Map<String, Map<String, Object>> batches = new LinkedHashMap<>();
        public boolean cheatUnlocked;
        public Set<String> installedUpgrades;
    }

    private final PlayerStore store;

    public ShopService() {
        this.store = null;
    }

    @org.springframework.beans.factory.annotation.Autowired
    public ShopService(PlayerStore store) {
        this.store = store;
    }

    private Object persisted(HttpSession s, java.util.function.Supplier<Object> action) {
        return store == null || s.getAttribute("userId") == null
            ? action.get()
            : store.execute(s, p -> action.get());
    }

    public Object state(HttpSession s) {
        return persisted(s, () -> stateInternal(s));
    }

    public Object equip(HttpSession s, String id) {
        return persisted(s, () -> equipInternal(s, id));
    }

    public Object purchase(HttpSession s, String id, String request) {
        if (store == null || s.getAttribute("userId") == null) return purchaseInternal(
            s,
            id,
            request
        );
        return store.execute(s, p -> {
            if (
                com.mousecafe.config.BranchRules.dailyCycle(p.currentBranchId) &&
                !p.operation.phase.equals("PREPARING") &&
                !"LOTTERY_TICKET".equals(id)
            ) throw error(HttpStatus.CONFLICT, "仅营业前可以购买设备或配方");
            Object result = purchaseInternal(s, id, request);
            var item = ShopItemConfig.find(id);
            if (item != null && item.category().equals("EQUIPMENT")) p.operation.installed.add(id);
            return stateInternal(s);
        });
    }

    public Object roll(HttpSession s, String request) {
        return persisted(s, () -> rollInternal(s, request));
    }

    public Object redeem(HttpSession s, String code) {
        return persisted(s, () -> {
            synchronized (s) {
                Wallet w = wallet(s);
                if (!"root".equals(code)) throw error(HttpStatus.BAD_REQUEST, "作弊码无效");
                SKINS.forEach(skin -> w.ownedSkins.add(skin.id()));
                for (var item : ShopItemConfig.ITEMS) {
                    if (item.category().equals("EQUIPMENT")) w.purchasedUpgrades.add(item.id());
                    else if (item.category().equals("RECIPE")) w.ownedRecipes.add(item.id());
                }
                if (!w.cheatUnlocked) {
                    w.lotteryTickets += 10;
                    w.cheatUnlocked = true;
                }
                return stateInternal(s);
            }
        });
    }

    public Object rollTen(HttpSession s, String request) {
        return persisted(s, () -> {
            synchronized (s) {
                Wallet w = wallet(s);
                validateId(request);
                if (w.rolls.containsKey(request)) throw error(
                    HttpStatus.CONFLICT,
                    "请求编号已用于单次摇奖"
                );
                if (w.batches.containsKey(request)) return w.batches.get(request);
                if (w.lotteryTickets < 10) throw error(
                    HttpStatus.CONFLICT,
                    "十连抽需要 10 张抽奖券"
                );
                var results = new ArrayList<Object>();
                for (int i = 0; i < 10; i++) results.add(
                    grant(
                        s,
                        request + "/" + i,
                        LotteryPoolConfig.at(random.nextInt(LotteryPoolConfig.totalWeight()))
                    )
                );
                var result = Map.<String, Object>of(
                    "requestId",
                    request,
                    "results",
                    results,
                    "lotteryTickets",
                    w.lotteryTickets
                );
                w.batches.put(request, result);
                return result;
            }
        });
    }

    private final SecureRandom random = new SecureRandom();

    public static Wallet wallet(HttpSession s) {
        long user = owner(s);
        Wallet w = (Wallet) s.getAttribute("wallet");
        if (w == null || w.user != user) {
            w = new Wallet();
            w.user = user;
            s.setAttribute("wallet", w);
        }
        return w;
    }

    private Object stateInternal(HttpSession s) {
        synchronized (s) {
            Wallet w = s.getAttribute("userId") == null ? new Wallet() : wallet(s);
            return Map.of(
                "coins",
                w.coins,
                "lotteryTickets",
                w.lotteryTickets,
                "ownedSkins",
                List.copyOf(w.ownedSkins),
                "equippedSkinId",
                w.equippedSkinId,
                "purchasedUpgrades",
                List.copyOf(w.purchasedUpgrades),
                "ownedRecipes",
                List.copyOf(w.ownedRecipes),
                "installedUpgrades",
                w.installedUpgrades == null
                    ? List.copyOf(w.purchasedUpgrades)
                    : List.copyOf(w.installedUpgrades)
            );
        }
    }

    private Object equipInternal(HttpSession s, String id) {
        synchronized (s) {
            Wallet w = wallet(s);
            if (!"DEFAULT".equals(id) && !w.ownedSkins.contains(id)) throw error(
                HttpStatus.FORBIDDEN,
                "尚未拥有该皮肤"
            );
            w.equippedSkinId = id;
            return stateInternal(s);
        }
    }

    private static void validateId(String id) {
        if (id == null || !id.matches("[a-zA-Z0-9-]{8,64}")) throw error(
            HttpStatus.BAD_REQUEST,
            "请求编号无效"
        );
    }

    public static boolean eligible(Wallet w, ShopItemConfig.Item item) {
        return (
            w.purchasedUpgrades.containsAll(item.requiredEquipmentIds()) &&
            (!item.requiresRecipeToolkit() || w.purchasedUpgrades.contains("TOOLKIT"))
        );
    }

    public static List<String> availableRecipes(Wallet w) {
        return w.ownedRecipes
            .stream()
            .filter(id -> {
                var item = ShopItemConfig.find(id);
                return item == null
                    ? List.of("AMERICANO", "LATTE").contains(id)
                    : eligible(w, item);
            })
            .toList();
    }

    private Object purchaseInternal(HttpSession s, String itemId, String requestId) {
        synchronized (s) {
            Wallet w = wallet(s);
            validateId(requestId);
            if (w.purchases.containsKey(requestId)) {
                if (!Objects.equals(w.purchases.get(requestId), itemId)) throw error(
                    HttpStatus.CONFLICT,
                    "请求编号已用于其他商品"
                );
                return stateInternal(s);
            }
            var item = ShopItemConfig.find(itemId);
            if (item == null) throw error(HttpStatus.NOT_FOUND, "商品不存在");
            if (
                w.purchasedUpgrades.contains(itemId) || w.ownedRecipes.contains(itemId)
            ) throw error(HttpStatus.CONFLICT, "已经拥有该商品");
            if (!eligible(w, item)) throw error(HttpStatus.CONFLICT, "需要先购买前置设备");
            if (w.coins < item.price()) throw error(HttpStatus.CONFLICT, "金币不足");
            w.coins -= item.price();
            switch (item.category()) {
                case "EQUIPMENT" -> w.purchasedUpgrades.add(item.id());
                case "RECIPE" -> w.ownedRecipes.add(item.id());
                case "SPECIAL" -> {
                    if (item.purchaseType().equals("PERMANENT")) w.purchasedUpgrades.add(item.id());
                    else w.lotteryTickets++;
                }
                default -> throw new IllegalStateException("Unknown category");
            }
            w.purchases.put(requestId, itemId);
            return stateInternal(s);
        }
    }

    private Object rollInternal(HttpSession s, String requestId) {
        synchronized (s) {
            Wallet w = wallet(s);
            validateId(requestId);
            if (w.batches.containsKey(requestId)) throw error(
                HttpStatus.CONFLICT,
                "请求编号已用于十连抽"
            );
            if (w.rolls.containsKey(requestId)) return w.rolls.get(requestId);
            if (w.lotteryTickets <= 0) throw error(
                HttpStatus.CONFLICT,
                "没有抽奖券，可以去老板那里购买。"
            );
            return grant(
                s,
                requestId,
                LotteryPoolConfig.at(random.nextInt(LotteryPoolConfig.totalWeight()))
            );
        }
    }

    // Package-private to exercise every reward without adding production debug endpoints.
    Object grant(HttpSession s, String requestId, LotteryPoolConfig.Reward reward) {
        Wallet w = wallet(s);
        if (w.rolls.containsKey(requestId)) return w.rolls.get(requestId);
        if (w.lotteryTickets <= 0) throw error(HttpStatus.CONFLICT, "没有抽奖券");
        w.lotteryTickets--;
        boolean duplicate = false;
        int converted = 0;
        switch (reward.type()) {
            case "SKIN" -> {
                duplicate = !w.ownedSkins.add(reward.skinId());
                if (duplicate) {
                    converted = LotteryPoolConfig.DUPLICATE_COINS.get(reward.rarity());
                    w.coins += converted;
                }
            }
            case "COIN" -> w.coins += reward.amount();
            case "TICKET" -> w.lotteryTickets += reward.amount();
            default -> throw new IllegalStateException("Unknown reward");
        }
        var result = Map.<String, Object>of(
            "reward",
            reward,
            "duplicate",
            duplicate,
            "convertedCoins",
            converted,
            "requestId",
            requestId,
            "lotteryTickets",
            w.lotteryTickets
        );
        w.rolls.put(requestId, result);
        return result;
    }
}
