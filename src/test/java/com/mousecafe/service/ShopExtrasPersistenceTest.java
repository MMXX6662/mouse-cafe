package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.mock.web.MockHttpSession;

@EnabledIfEnvironmentVariable(named = "MYSQL_TEST_URL", matches = ".+")
class ShopExtrasPersistenceTest {

    final JdbcTemplate jdbc = new JdbcTemplate(
        new DriverManagerDataSource(System.getenv("MYSQL_TEST_URL"), "root", "")
    );
    final ObjectMapper json = new ObjectMapper();
    final PlayerStore store = MyBatisTestSupport.players(jdbc, json);

    MockHttpSession user() {
        var u = MyBatisTestSupport.accounts(jdbc).register(
            "x" + UUID.randomUUID().toString().replace("-", "").substring(0, 16),
            "test-password",
            "test-password"
        );
        var s = new MockHttpSession();
        s.setAttribute("userId", u.id());
        return s;
    }

    MockHttpSession sessionFor(MockHttpSession s) {
        var n = new MockHttpSession();
        n.setAttribute("userId", s.getAttribute("userId"));
        return n;
    }

    @Test
    void concurrentBatchAndRedemptionSurviveServiceReload() throws Exception {
        var s = user();
        var shop = new ShopService(store);
        shop.redeem(s, "root");
        var other = sessionFor(s);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> shop.rollTen(s, "parallel-batch-001"));
            var b = pool.submit(() -> shop.rollTen(other, "parallel-batch-001"));
            assertThat(json.readTree(json.writeValueAsString(a.get()))).isEqualTo(
                json.readTree(json.writeValueAsString(b.get()))
            );
        }
        var before = json.valueToTree(shop.state(s));
        var reloaded = new ShopService(MyBatisTestSupport.players(jdbc, new ObjectMapper()));
        reloaded.rollTen(sessionFor(s), "parallel-batch-001");
        reloaded.redeem(sessionFor(s), "root");
        com.fasterxml.jackson.databind.JsonNode after = json.valueToTree(
            reloaded.state(sessionFor(s))
        );
        assertThat(after).isEqualTo(before);
        assertThat(json.valueToTree(shop.state(user())).path("ownedSkins").size()).isZero();
    }

    @Test
    void permanentRobotSurvivesReloadAndConcurrentPurchase() throws Exception {
        var s = user();
        store.execute(s, p -> {
            p.wallet.coins = 8000;
            return true;
        });
        var shop = new ShopService(store);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() ->
                shop.purchase(s, "AI_ROBOT_ASSISTANT", "robot-persistence-001")
            );
            var b = pool.submit(() ->
                shop.purchase(sessionFor(s), "AI_ROBOT_ASSISTANT", "robot-persistence-001")
            );
            a.get();
            b.get();
        }
        var reloaded = new ShopService(MyBatisTestSupport.players(jdbc, new ObjectMapper()));
        var state = json.valueToTree(reloaded.state(sessionFor(s)));
        assertThat(state.path("coins").asLong()).isZero();
        assertThat(state.path("purchasedUpgrades").toString()).contains("AI_ROBOT_ASSISTANT");
        assertThat(state.path("lotteryTickets").asInt()).isZero();
    }

    @Test
    void distinctConcurrentBatchesCannotOverdraw() throws Exception {
        var s = user();
        var shop = new ShopService(store);
        store.execute(s, p -> {
            p.wallet.lotteryTickets = 10;
            return true;
        });
        var other = sessionFor(s);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var tasks = List.<Callable<Boolean>>of(
                () -> {
                    try {
                        shop.rollTen(s, "distinct-batch-001");
                        return true;
                    } catch (org.springframework.web.server.ResponseStatusException e) {
                        return false;
                    }
                },
                () -> {
                    try {
                        shop.rollTen(other, "distinct-batch-002");
                        return true;
                    } catch (org.springframework.web.server.ResponseStatusException e) {
                        return false;
                    }
                }
            );
            var results = pool.invokeAll(tasks);
            long successes = 0;
            for (var r : results) if (r.get()) successes++;
            // A batch can itself win tickets. Always compare actual charges and rewards, not random outcomes.
            var p = store.execute(s, x -> x);
            assertThat(p.wallet.lotteryTickets).isGreaterThanOrEqualTo(0);
            assertThat(p.wallet.batches).hasSize((int) successes);
            assertThat(successes).isGreaterThanOrEqualTo(1);
        }
    }

    @Test
    void olderWalletJsonStillLoads() {
        var s = user();
        store.execute(s, p -> true);
        long id = (Long) s.getAttribute("userId");
        jdbc.update(
            "UPDATE cafe_progress SET payload=JSON_REMOVE(payload,'$.wallet.cheatUnlocked','$.wallet.batches') WHERE user_id=?",
            id
        );
        var p = store.execute(s, x -> x);
        assertThat(p.wallet.cheatUnlocked).isFalse();
        assertThat(p.wallet.batches).isEmpty();
        new ShopService(store).redeem(s, "root");
    }
}
