package com.mousecafe.controller;

import com.mousecafe.service.ShopService;
import jakarta.servlet.http.HttpSession;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shop")
public class ShopController {

    private final ShopService shop;

    public ShopController(ShopService shop) {
        this.shop = shop;
    }

    @GetMapping("/assets")
    public Object assets() {
        var paths = new java.util.ArrayList<String>();
        var resolver =
            new org.springframework.core.io.support.PathMatchingResourcePatternResolver();
        try {
            for (var resource : resolver.getResources("classpath*:static/assets/cafe/**/*.png")) {
                String url = resource.getURL().toString();
                int start = url.indexOf("static/assets/cafe/");
                if (start >= 0) paths.add(
                    java.net.URLDecoder.decode(
                        url.substring(start + 6),
                        java.nio.charset.StandardCharsets.UTF_8
                    ).replace("+", "%2B")
                );
            }
        } catch (java.io.IOException e) {
            throw new IllegalStateException("素材目录读取失败", e);
        }
        return paths;
    }

    public record Purchase(String itemId, String requestId) {}

    @PostMapping("/purchase")
    public Object purchase(HttpSession s, @RequestBody Purchase body) {
        return shop.purchase(s, body.itemId(), body.requestId());
    }

    public record Equip(String skinId) {}

    public record Roll(String requestId) {}

    @GetMapping("/catalog")
    public Object catalog() {
        return Map.of(
            "skins",
            ShopService.SKINS,
            "items",
            com.mousecafe.config.ShopItemConfig.ITEMS,
            "rewards",
            com.mousecafe.config.LotteryPoolConfig.REWARDS,
            "totalWeight",
            com.mousecafe.config.LotteryPoolConfig.totalWeight(),
            "duplicateCoins",
            com.mousecafe.config.LotteryPoolConfig.DUPLICATE_COINS,
            "ticketCost",
            1,
            "initialTickets",
            0
        );
    }

    @GetMapping("/state")
    public Object state(HttpSession s) {
        return shop.state(s);
    }

    @PostMapping("/equip")
    public Object equip(HttpSession s, @RequestBody Equip body) {
        return shop.equip(s, body.skinId());
    }

    @PostMapping("/roll")
    public Object roll(HttpSession s, @RequestBody Roll body) {
        return shop.roll(s, body.requestId());
    }

    @PostMapping("/roll-ten")
    public Object rollTen(HttpSession s, @RequestBody Roll body) {
        return shop.rollTen(s, body.requestId());
    }

    public record Cheat(String code) {
        @Override
        public String toString() {
            return "Cheat[redacted]";
        }
    }

    @PostMapping("/redeem")
    public Object redeem(HttpSession s, @RequestBody Cheat body) {
        return shop.redeem(s, body.code());
    }
}
