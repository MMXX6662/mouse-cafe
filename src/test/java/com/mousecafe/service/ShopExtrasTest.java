package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class ShopExtrasTest {

    MockHttpSession user(long id) {
        var s = new MockHttpSession();
        s.setAttribute("userId", id);
        return s;
    }

    @Test
    void redemptionUnlocksWithoutChangingCoinsOrEquippedSkinAndOnlyGrantsTicketsOnce() {
        var service = new ShopService();
        var s = user(1);
        var w = ShopService.wallet(s);
        w.coins = 123;
        assertThatThrownBy(() -> service.redeem(s, "wrong")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
        assertThat(w.ownedSkins).isEmpty();
        assertThat(w.lotteryTickets).isZero();
        service.redeem(s, "root");
        assertThat(w.ownedSkins).hasSize(6);
        assertThat(w.purchasedUpgrades).hasSize(8);
        assertThat(w.ownedRecipes).hasSize(6);
        assertThat(w.lotteryTickets).isEqualTo(10);
        assertThat(w.coins).isEqualTo(123);
        assertThat(w.equippedSkinId).isEqualTo("DEFAULT");
        service.redeem(s, "root");
        assertThat(w.lotteryTickets).isEqualTo(10);
        assertThat(ShopService.wallet(user(2)).ownedSkins).isEmpty();
    }

    @Test
    void insufficientTicketsAreNotSpentAndBatchRetryReturnsSameTen() {
        var service = new ShopService();
        var s = user(1);
        var w = ShopService.wallet(s);
        w.lotteryTickets = 9;
        assertThatThrownBy(() -> service.rollTen(s, "batch-check-001")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
        assertThat(w.lotteryTickets).isEqualTo(9);
        assertThat(w.rolls).isEmpty();
        service.redeem(s, "root");
        w.lotteryTickets = 10;
        var result = (Map<?, ?>) service.rollTen(s, "batch-check-001");
        var results = (List<Map<String, Object>>) result.get("results");
        assertThat(results).hasSize(10);
        int ticketRewards = 0;
        long coinRewards = 0;
        for (var r : results) {
            var reward = (com.mousecafe.config.LotteryPoolConfig.Reward) r.get("reward");
            if (reward.type().equals("TICKET")) ticketRewards += reward.amount();
            if (reward.type().equals("COIN")) coinRewards += reward.amount();
            coinRewards += ((Number) r.get("convertedCoins")).longValue();
        }
        assertThat(w.lotteryTickets).isEqualTo(ticketRewards);
        assertThat(w.coins).isEqualTo(coinRewards);
        assertThat(service.rollTen(s, "batch-check-001")).isEqualTo(result);
        assertThat(w.lotteryTickets).isEqualTo(ticketRewards);
        assertThat(w.coins).isEqualTo(coinRewards);
        assertThatThrownBy(() -> service.roll(s, "batch-check-001")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
    }

    @Test
    void guestAndMalformedRequestsCannotGrantAnything() {
        var service = new ShopService();
        assertThatThrownBy(() -> service.redeem(new MockHttpSession(), "root")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
        var s = user(1);
        service.redeem(s, "root");
        assertThatThrownBy(() -> service.rollTen(s, "invalid/id")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
        service.roll(s, "single-check-001");
        assertThatThrownBy(() -> service.rollTen(s, "single-check-001")).isInstanceOf(
            org.springframework.web.server.ResponseStatusException.class
        );
    }
}
