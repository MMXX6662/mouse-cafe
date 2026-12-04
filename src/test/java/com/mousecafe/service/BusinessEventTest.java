package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.mousecafe.config.BusinessEventConfig;
import com.mousecafe.model.*;
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class BusinessEventTest {

    final BusinessEventCandidateService candidates = new BusinessEventCandidateService();
    final ShopService.Wallet wallet = new ShopService.Wallet();

    @Test
    void onlyUsableRecipesEnterCandidates() {
        assertThat(candidates.buildCandidates(wallet))
            .extracting(BusinessEvent::id)
            .containsExactly(
                "BUSY_HOUR",
                "PATIENT_CUSTOMERS",
                "BONUS_TIPS",
                "AMERICANO_RUSH",
                "LATTE_RUSH"
            );
        wallet.ownedRecipes.addAll(List.of("CARAMEL_LATTE", "ICED_LATTE"));
        assertThat(candidates.buildCandidates(wallet))
            .extracting(BusinessEvent::id)
            .doesNotContain("CARAMEL_DAY", "ICED_DRINK_DAY");
        wallet.purchasedUpgrades.add("SYRUP");
        assertThat(candidates.buildCandidates(wallet))
            .extracting(BusinessEvent::id)
            .contains("CARAMEL_DAY")
            .doesNotContain("ICED_DRINK_DAY");
        wallet.purchasedUpgrades.add("ICE");
        assertThat(candidates.buildCandidates(wallet)).hasSize(7);
    }

    @Test
    void rejectUnknownLockedNonJsonExtraFieldsAndLongReasons() throws Exception {
        var ai = new AiBusinessEventService();
        var legal = candidates.buildCandidates(wallet);
        assertThat(
            ai.validate("{\"eventId\":\"LATTE_RUSH\",\"reason\":\"已熟悉拿铁制作。\"}", legal)
        ).isNotNull();
        for (String id : List.of("ICE_CREAM_DAY", "ICED_DRINK_DAY", "CARAMEL_DAY"))
            assertThat(
                ai.validate("{\"eventId\":\"" + id + "\",\"reason\":\"测试\"}", legal)
            ).isNull();
        assertThat(
            ai.validate("{\"eventId\":\"LATTE_RUSH\",\"reason\":\"测试\",\"value\":500}", legal)
        ).isNull();
        assertThat(
            ai.validate(
                "{\"eventId\":\"LATTE_RUSH\",\"reason\":\"" + "字".repeat(51) + "\"}",
                legal
            )
        ).isNull();
        assertThatThrownBy(() -> ai.validate("```json\n{}\n```", legal)).isInstanceOf(
            Exception.class
        );
        assertThatThrownBy(() ->
            ai.validate("{\"eventId\":\"LATTE_RUSH\",\"reason\":\"好\"}{}", legal)
        ).isInstanceOf(Exception.class);
        assertThat(ai.validate("", legal)).isNull();
    }

    @Test
    void fixedEffectsWeightedSelectionAndDailyReset() {
        var orders = new OrderService(new RecipeService());
        var available = List.of("AMERICANO", "LATTE");
        assertThat(
            orders.create(2, available, "PATIENT_CUSTOMERS", true).patienceSeconds()
        ).isEqualTo(72);
        assertThat(
            orders.create(1, available, "PATIENT_CUSTOMERS", true).patienceSeconds()
        ).isNull();
        assertThat(orders.create(1, available, "BONUS_TIPS", true).reward()).isEqualTo(14);
        assertThat(orders.create(2, available, "BONUS_TIPS", true).reward()).isEqualTo(18);
        int latte = 0;
        for (int i = 0; i < 1000; i++) if (
            orders.choose(available, "LATTE_RUSH", (i + .5) / 1000).equals("LATTE")
        ) latte++;
        assertThat(latte).isEqualTo(600);
        assertThat(BusinessEventConfig.multiplier("BUSY_HOUR", "SPAWN")).isEqualTo(.85);
        var game = new GameService(orders, new RecipeService());
        var s = new GameState();
        s.eventId = "BONUS_TIPS";
        var a = game.next(s);
        s.clock += 5000;
        game.serve(s, a.orderId(), a.requiredComposition());
        var b = game.next(s);
        s.clock += 61000;
        game.end(s);
        var stats = game.stats(s, wallet);
        assertThat(stats.americanoOrders()).isEqualTo(1);
        assertThat(stats.latteOrders()).isEqualTo(1);
        assertThat(stats.ordersCompleted()).isEqualTo(1);
        assertThat(stats.ordersFailed()).isEqualTo(1);
        assertThat(stats.customersLeftBecauseOfWaiting()).isEqualTo(1);
        assertThat(stats.averageServeTime()).isEqualTo(5);
        assertThat(stats.coinsEarned()).isEqualTo(14);
        game.start(s);
        assertThat(s.eventId).isNull();
        assertThat(s.requested).isEmpty();
        assertThat(s.waitingLeft).isZero();
        assertThat(s.money).isZero();
    }

    @Test
    void nativeHttpProtocolMalformedAndTimeout() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        var count = new AtomicInteger();
        var received = new ArrayList<String>();
        server.createContext("/chat/completions", exchange -> {
            count.incrementAndGet();
            received.add(
                new String(
                    exchange.getRequestBody().readAllBytes(),
                    java.nio.charset.StandardCharsets.UTF_8
                )
            );
            byte[] body =
                "{\"choices\":[{\"message\":{\"content\":\"{\\\"eventId\\\":\\\"LATTE_RUSH\\\",\\\"reason\\\":\\\"适度增加拿铁订单。\\\"}\"}}]}".getBytes(
                    java.nio.charset.StandardCharsets.UTF_8
                );
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            var ai = new AiBusinessEventService(
                HttpClient.newHttpClient(),
                URI.create(
                    "http://127.0.0.1:" + server.getAddress().getPort() + "/chat/completions"
                ),
                "test-only",
                "test-model",
                Duration.ofSeconds(2)
            );
            var stats = new DailyBusinessStats(
                1,
                1,
                0,
                1,
                0,
                0,
                0,
                5,
                0,
                12,
                100,
                List.of("AMERICANO", "LATTE"),
                List.of()
            );
            assertThat(ai.select(stats, candidates.buildCandidates(wallet)).eventId()).isEqualTo(
                "LATTE_RUSH"
            );
            assertThat(count.get()).isEqualTo(1);
            assertThat(received.getFirst())
                .contains("candidateEvents", "previousDay", "json_object")
                .doesNotContain("ICED_DRINK_DAY", "CARAMEL_DAY", "username", "password");
            var noKey = new AiBusinessEventService(
                HttpClient.newHttpClient(),
                URI.create("http://127.0.0.1:" + server.getAddress().getPort()),
                "",
                "test",
                Duration.ofMillis(50)
            );
            assertThat(noKey.select(stats, candidates.buildCandidates(wallet))).isNull();
            assertThat(count.get()).isEqualTo(1);
        } finally {
            server.stop(0);
        }
    }

    @Test
    void networkErrorMalformedBodyAndDeadlineReturnControl() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/bad", x -> {
            byte[] b = "not-json".getBytes();
            x.sendResponseHeaders(200, b.length);
            x.getResponseBody().write(b);
            x.close();
        });
        server.createContext("/slow", x -> {
            try {
                Thread.sleep(300);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            x.close();
        });
        server.start();
        var stats = new DailyBusinessStats(
            1,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            List.of("AMERICANO", "LATTE"),
            List.of()
        );
        var legal = candidates.buildCandidates(wallet);
        int port = server.getAddress().getPort();
        try {
            var bad = new AiBusinessEventService(
                HttpClient.newHttpClient(),
                URI.create("http://127.0.0.1:" + port + "/bad"),
                "test",
                "test",
                Duration.ofSeconds(1)
            );
            assertThatThrownBy(() -> bad.select(stats, legal)).isInstanceOf(Exception.class);
            var slow = new AiBusinessEventService(
                HttpClient.newHttpClient(),
                URI.create("http://127.0.0.1:" + port + "/slow"),
                "test",
                "test",
                Duration.ofMillis(80)
            );
            long before = System.nanoTime();
            assertThatThrownBy(() -> slow.select(stats, legal)).isInstanceOf(Exception.class);
            assertThat((System.nanoTime() - before) / 1_000_000).isLessThan(1500);
        } finally {
            server.stop(0);
        }
        var offline = new AiBusinessEventService(
            HttpClient.newHttpClient(),
            URI.create("http://127.0.0.1:" + port + "/bad"),
            "test",
            "test",
            Duration.ofMillis(200)
        );
        assertThatThrownBy(() -> offline.select(stats, legal)).isInstanceOf(Exception.class);
    }
}
