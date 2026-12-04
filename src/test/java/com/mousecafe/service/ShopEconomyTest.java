package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.mousecafe.config.LotteryPoolConfig;
import com.mousecafe.config.ShopItemConfig;
import com.mousecafe.model.DrinkComposition;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class ShopEconomyTest {

    @Test
    void originalAppearanceIsFreeButCaramelMustBeWon() {
        var shop = new ShopService();
        var session = new MockHttpSession();
        session.setAttribute("userId", 1L);
        var w = ShopService.wallet(session);
        assertThat(w.equippedSkinId).isEqualTo("DEFAULT");
        assertThat(w.ownedSkins).isEmpty();
        assertThatThrownBy(() -> shop.equip(session, "CARAMEL")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
        shop.equip(session, "DEFAULT");
        w.lotteryTickets = 1;
        var reward = LotteryPoolConfig.REWARDS.stream()
            .filter(r -> r.skinId().equals("CARAMEL"))
            .findFirst()
            .orElseThrow();
        var result = (Map<?, ?>) shop.grant(session, "first-caramel", reward);
        assertThat(result.get("duplicate")).isEqualTo(false);
        assertThat(w.coins).isZero();
        assertThat(w.ownedSkins).containsExactly("CARAMEL");
        shop.equip(session, "CARAMEL");
        assertThat(w.equippedSkinId).isEqualTo("CARAMEL");
        shop.equip(session, "DEFAULT");
        assertThat(w.equippedSkinId).isEqualTo("DEFAULT");
        assertThat(w.ownedSkins).containsExactly("CARAMEL");
    }

    @Test
    void eachRewardGrantsOnceAndEveryDuplicateConverts() {
        var shop = new ShopService();
        for (var reward : LotteryPoolConfig.REWARDS) {
            var session = new MockHttpSession();
            session.setAttribute("userId", 1L);
            var w = ShopService.wallet(session);
            w.lotteryTickets = 2;
            Object first = shop.grant(session, "one", reward);
            long coins = w.coins;
            int tickets = w.lotteryTickets;
            assertThat(shop.grant(session, "one", reward)).isEqualTo(first);
            assertThat(w.coins).isEqualTo(coins);
            assertThat(w.lotteryTickets).isEqualTo(tickets);
            switch (reward.type()) {
                case "COIN" -> {
                    assertThat(coins).isEqualTo(reward.amount());
                    assertThat(tickets).isEqualTo(1);
                }
                case "TICKET" -> {
                    assertThat(tickets).isEqualTo(1 + reward.amount());
                    assertThat(coins).isZero();
                }
                case "SKIN" -> {
                    assertThat(w.ownedSkins).contains(reward.skinId());
                    shop.grant(session, "two", reward);
                    assertThat(w.coins - coins).isEqualTo(
                        LotteryPoolConfig.DUPLICATE_COINS.get(reward.rarity()).longValue()
                    );
                }
            }
        }
    }

    @Test
    void weightedIntervalsCoverPoolAndEconomyDoesNotSelfFund() {
        Map<String, Integer> counts = new HashMap<>();
        for (int i = 0; i < LotteryPoolConfig.totalWeight(); i++) counts.merge(
            LotteryPoolConfig.at(i).id(),
            1,
            Integer::sum
        );
        double coins = 0,
            tickets = 0;
        for (var r : LotteryPoolConfig.REWARDS) {
            assertThat(counts.get(r.id())).isEqualTo(r.weight());
            double probability = (double) r.weight() / LotteryPoolConfig.totalWeight();
            if (r.type().equals("TICKET")) tickets += probability * r.amount();
            else coins +=
                probability *
                (r.type().equals("COIN")
                    ? r.amount()
                    : LotteryPoolConfig.DUPLICATE_COINS.get(r.rarity()));
        }
        assertThat(tickets).isEqualTo(.06);
        assertThat(coins / (1 - tickets)).isLessThan(ShopItemConfig.find("LOTTERY_TICKET").price());
    }

    @Test
    void recipesRequireExactFlavorAndIce() {
        var recipes = new RecipeService();
        assertThat(
            recipes.matches(recipes.recipe("CARAMEL_LATTE"), recipes.recipe("VANILLA_LATTE"))
        ).isFalse();
        assertThat(
            recipes.matches(recipes.recipe("ICED_LATTE"), recipes.recipe("LATTE"))
        ).isFalse();
        assertThat(
            recipes.matches(recipes.recipe("LATTE"), new DrinkComposition(1, false, true))
        ).isTrue();
        assertThatThrownBy(() -> recipes.recipe("UNRELEASED")).isInstanceOf(
            IllegalArgumentException.class
        );
    }

    @Test
    void noSyrupEquipmentOrUnpurchasedRecipeCannotAppear() {
        var w = new ShopService.Wallet();
        w.purchasedUpgrades.add("SYRUP");
        assertThat(ShopService.availableRecipes(w)).containsExactly("AMERICANO", "LATTE");
        w.ownedRecipes.add("CARAMEL_LATTE");
        assertThat(ShopService.availableRecipes(w)).contains("CARAMEL_LATTE");
        w.purchasedUpgrades.clear();
        assertThat(ShopService.availableRecipes(w)).doesNotContain("CARAMEL_LATTE");
    }
}
