package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.model.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.mock.web.MockHttpSession;

@EnabledIfEnvironmentVariable(named = "MYSQL_TEST_URL", matches = ".+")
class BusinessEventPersistenceTest {

    final DriverManagerDataSource ds = new DriverManagerDataSource(
        System.getenv("MYSQL_TEST_URL"),
        "root",
        ""
    );
    final JdbcTemplate jdbc = new JdbcTemplate(ds);
    final AtomicInteger calls = new AtomicInteger();
    final BusinessEventCandidateService candidates = new BusinessEventCandidateService();
    final AiBusinessEventService ai = new AiBusinessEventService() {
        @Override
        public Choice select(DailyBusinessStats stats, List<BusinessEvent> legal) {
            calls.incrementAndGet();
            return new Choice("LATTE_RUSH", "适度增加拿铁订单。");
        }
    };

    MockHttpSession user() {
        var account = MyBatisTestSupport.accounts(jdbc).register(
            "t" + UUID.randomUUID().toString().replace("-", "").substring(0, 16),
            "test-password",
            "test-password"
        );
        var s = new MockHttpSession();
        s.setAttribute("userId", account.id());
        return s;
    }

    DailyBusinessStats stats() {
        return new DailyBusinessStats(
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
    }

    @Test
    void persistedOnceAcrossStoreInstancesAndConcurrentCalls() throws Exception {
        var session = user();
        long id = (Long) session.getAttribute("userId");
        var events = MyBatisTestSupport.events(ds, ai, candidates);
        var w = new ShopService.Wallet();
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> events.getOrCreate(id, 2, stats(), w));
            var b = pool.submit(() ->
                MyBatisTestSupport.events(ds, ai, candidates).getOrCreate(id, 2, stats(), w)
            );
            assertThat(a.get()).isEqualTo(b.get());
            assertThat(calls.get()).isEqualTo(1);
        }
        var again = MyBatisTestSupport.events(ds, ai, candidates).getOrCreate(id, 2, stats(), w);
        assertThat(again.event().id()).isEqualTo("LATTE_RUSH");
        events.getOrCreate(id, 3, stats(), w);
        assertThat(calls.get()).isEqualTo(2);
    }

    @Test
    void failedOrIllegalAiIsCachedAndNeverBlocksNextDay() {
        for (boolean throwsError : List.of(false, true)) {
            long id = (Long) user().getAttribute("userId");
            var attempted = new AtomicInteger();
            var broken = new AiBusinessEventService() {
                @Override
                public Choice select(DailyBusinessStats s, List<BusinessEvent> c) {
                    attempted.incrementAndGet();
                    if (throwsError) throw new RuntimeException("simulated network failure");
                    return new Choice("ICE_CREAM_DAY", "非法");
                }
            };
            var events = MyBatisTestSupport.events(ds, broken, candidates);
            var w = new ShopService.Wallet();
            var first = events.getOrCreate(id, 2, stats(), w);
            assertThat(first.fallbackUsed()).isTrue();
            assertThat(first.event().id()).isEqualTo("BUSY_HOUR");
            assertThat(events.getOrCreate(id, 2, stats(), w)).isEqualTo(first);
            assertThat(attempted.get()).isEqualTo(1);
        }
    }

    @Test
    void crashReservationSuppressesAnotherAiCall() {
        long id = (Long) user().getAttribute("userId");
        jdbc.update(
            "INSERT INTO business_events(user_id,day_number,event_id,reason,fallback_used) VALUES(?,2,'BUSY_HOUR','本地安排',true)",
            id
        );
        assertThat(
            MyBatisTestSupport.events(ds, ai, candidates)
                .getOrCreate(id, 2, stats(), new ShopService.Wallet())
                .fallbackUsed()
        ).isTrue();
        assertThat(calls.get()).isZero();
    }

    @Test
    void playerMoneyEquipmentDayAndStorySurviveNewStoreAndSession() {
        var s = user();
        var store = MyBatisTestSupport.players(jdbc, new ObjectMapper());
        store.execute(s, p -> {
            p.wallet.coins = 123;
            p.wallet.purchasedUpgrades.add("ICE");
            p.game.day = 4;
            p.storyViewed = true;
            return true;
        });
        var other = new MockHttpSession();
        other.setAttribute("userId", s.getAttribute("userId"));
        var data = MyBatisTestSupport.players(jdbc, new ObjectMapper()).execute(other, p -> p);
        assertThat(data.wallet.coins).isEqualTo(123);
        assertThat(data.wallet.purchasedUpgrades).contains("ICE");
        assertThat(data.game.day).isEqualTo(4);
        assertThat(data.storyViewed).isTrue();
        long otherCoins = store.execute(user(), p -> p.wallet.coins);
        assertThat(otherCoins).isZero();
    }

    @Test
    void sameDayEventsAreIndependentAcrossBranches() {
        var session = user();
        long id = (Long) session.getAttribute("userId");
        var events = MyBatisTestSupport.events(ds, ai, candidates);
        var wallet = new ShopService.Wallet();
        events.getOrCreate(id, 2, stats(), wallet, "OLD_STREET");
        events.getOrCreate(id, 2, stats(), wallet, "VALLEY_TOWN");
        events.getOrCreate(id, 2, stats(), wallet, "OLD_STREET");
        assertThat(calls.get()).isEqualTo(2);
        assertThat(
            jdbc.queryForObject(
                "SELECT COUNT(*) FROM business_events WHERE user_id=? AND day_number=2",
                Integer.class,
                id
            )
        ).isEqualTo(2);
    }

    @Test
    void valleyEventCandidatesUseInstalledBranchEquipment() {
        var session = user();
        var store = MyBatisTestSupport.players(jdbc, new ObjectMapper());
        store.execute(session, p -> {
            p.wallet.purchasedUpgrades.addAll(List.of("ICE", "SYRUP"));
            p.wallet.ownedRecipes.addAll(List.of("ICED_AMERICANO", "CARAMEL_LATTE"));
            p.operation.installed.addAll(List.of("ICE", "SYRUP"));
            p.unlockedBranches.add("VALLEY_TOWN");
            return true;
        });
        new BranchService(store).enter(session, "VALLEY_TOWN");
        var selector = new AiBusinessEventService() {
            @Override
            public Choice select(DailyBusinessStats stats, List<BusinessEvent> legal) {
                assertThat(legal.stream().map(BusinessEvent::id)).doesNotContain(
                    "ICED_DRINK_DAY",
                    "CARAMEL_DAY"
                );
                return null;
            }
        };
        var runs = new RunService(
            new GameService(new OrderService(new RecipeService()), new RecipeService()),
            store,
            MyBatisTestSupport.events(ds, selector, candidates)
        );
        String run = ((Map<?, ?>) runs.open(session, 0)).get("runId").toString();
        var started = (Map<?, ?>) runs.start(session, run);
        assertThat(
            ((BusinessEventStore.Selection) started.get("businessEvent")).fallbackUsed()
        ).isTrue();
    }
}
