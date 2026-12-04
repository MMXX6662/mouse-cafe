package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.model.BusinessEvent;
import com.mousecafe.model.DailyBusinessStats;
import com.mousecafe.model.DayRecord;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.mock.web.MockHttpSession;

@EnabledIfEnvironmentVariable(named = "MYSQL_TEST_URL", matches = ".+")
class MyBatisTransactionTest {

    private final DriverManagerDataSource dataSource = new DriverManagerDataSource(
        System.getenv("MYSQL_TEST_URL"),
        "root",
        ""
    );
    private final JdbcTemplate assertions = new JdbcTemplate(dataSource);
    private final ObjectMapper json = new ObjectMapper();
    private final PlayerStore players = MyBatisTestSupport.players(assertions, json);

    private MockHttpSession account() {
        var user = MyBatisTestSupport.accounts(assertions).register(
            "mb" + UUID.randomUUID().toString().replace("-", "").substring(0, 18),
            "test-only-password",
            "test-only-password"
        );
        var session = new MockHttpSession();
        session.setAttribute("userId", user.id());
        return session;
    }

    @Test
    void failingStockWriteRollsBackWalletRuntimeWarehouseReceiptsAndDailyRecord() {
        MockHttpSession session = account();
        long userId = (Long) session.getAttribute("userId");
        players.execute(session, player -> {
            player.unlockedBranches.add("VALLEY_TOWN");
            player.wallet.coins = 1000;
            return null;
        });
        new BranchService(players).enter(session, "VALLEY_TOWN");
        String before = assertions.queryForObject(
            "SELECT payload FROM cafe_progress WHERE user_id=?",
            String.class,
            userId
        );

        assertThatThrownBy(() ->
            players.execute(session, player -> {
                player.wallet.coins = 700;
                player.operation.warehouse.put("COFFEE_BEANS", 3);
                player.game.day = 12;
                players.saveReceipt(userId, "rollback-test", "capacity", "{}");
                players.recordDay(userId, "VALLEY_TOWN", 11, new DayRecord(11, 300, 10, 0, 100));
                var stock = player.operation.devices.get("COFFEE_BEANS");
                stock.amount = stock.capacity + 1; // Fail after wallet, runtime and warehouse writes.
                return null;
            })
        )
            .isInstanceOf(DataAccessException.class)
            .hasMessageContaining("Check constraint");

        assertThat(
            assertions.queryForObject(
                "SELECT payload FROM cafe_progress WHERE user_id=?",
                String.class,
                userId
            )
        ).isEqualTo(before);
        assertThat(
            assertions.queryForObject(
                "SELECT COUNT(*) FROM operation_receipt WHERE user_id=?",
                Integer.class,
                userId
            )
        ).isZero();
        assertThat(
            assertions.queryForObject(
                "SELECT COUNT(*) FROM branch_daily_record WHERE user_id=?",
                Integer.class,
                userId
            )
        ).isZero();
        var restored = MyBatisTestSupport.players(assertions, json).execute(
            session,
            player -> player
        );
        assertThat(restored.wallet.coins).isEqualTo(1000);
        assertThat(restored.game.day).isEqualTo(1);
        assertThat(restored.operation.warehouse.get("COFFEE_BEANS")).isEqualTo(24);
        assertThat(restored.operation.devices.get("COFFEE_BEANS").amount).isZero();
    }

    @Test
    void independentEventReservationSurvivesRollbackAndDoesNotCallAiAgain() {
        MockHttpSession session = account();
        long userId = (Long) session.getAttribute("userId");
        players.execute(session, player -> null);
        AtomicInteger calls = new AtomicInteger();
        var ai = new AiBusinessEventService() {
            @Override
            public Choice select(DailyBusinessStats stats, List<BusinessEvent> legal) {
                calls.incrementAndGet();
                return null;
            }
        };
        var candidates = new BusinessEventCandidateService();
        var events = MyBatisTestSupport.events(dataSource, ai, candidates);
        assertThatThrownBy(() ->
            players.execute(session, player -> {
                events.getOrCreate(userId, 2, null, player.wallet);
                player.wallet.coins = 500;
                throw new IllegalStateException("simulated game rollback");
            })
        )
            .isInstanceOf(IllegalStateException.class)
            .hasMessage("simulated game rollback");

        assertThat(
            assertions.queryForObject(
                "SELECT COUNT(*) FROM business_events WHERE user_id=? AND day_number=2",
                Integer.class,
                userId
            )
        ).isEqualTo(1);
        var saved = MyBatisTestSupport.events(dataSource, ai, candidates).getOrCreate(
            userId,
            2,
            null,
            new ShopService.Wallet()
        );
        assertThat(saved.fallbackUsed()).isTrue();
        assertThat(calls.get()).isEqualTo(1);
        long restoredCoins = players.execute(session, player -> player.wallet.coins);
        assertThat(restoredCoins).isZero();
    }
}
