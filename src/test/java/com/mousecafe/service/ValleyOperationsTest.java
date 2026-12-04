package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.model.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.mock.web.MockHttpSession;

@EnabledIfEnvironmentVariable(named = "MYSQL_TEST_URL", matches = ".+")
class ValleyOperationsTest {

    final JdbcTemplate jdbc = new JdbcTemplate(
        new DriverManagerDataSource(System.getenv("MYSQL_TEST_URL"), "root", "")
    );
    final PlayerStore store = MyBatisTestSupport.players(jdbc, new ObjectMapper());
    final GameService game = new GameService(
        new OrderService(new RecipeService()),
        new RecipeService()
    );
    final OperationsService ops = new OperationsService(store, game);
    final RunService runs = new RunService(game, store, null);

    MockHttpSession account() {
        var user = MyBatisTestSupport.accounts(jdbc).register(
            "v9" + UUID.randomUUID().toString().replace("-", "").substring(0, 15),
            "test-only-password",
            "test-only-password"
        );
        var s = new MockHttpSession();
        s.setAttribute("userId", user.id());
        store.execute(s, p -> {
            p.unlockedBranches.add("VALLEY_TOWN");
            p.wallet.coins = 1000;
            return true;
        });
        new BranchService(store).enter(s, "VALLEY_TOWN");
        store.execute(s, p -> {
            p.runId = "test-operation";
            p.sessionId = s.getId();
            p.lastSeen = System.currentTimeMillis();
            p.started = true;
            p.paused = false;
            return true;
        });
        return s;
    }

    Object transfer(MockHttpSession s, String action, String material, String id) {
        return ops.transfer(
            s,
            "test-operation",
            new OperationsService.Transfer(id, action, material, 1040, 560)
        );
    }

    PlayerStore.PlayerData data(MockHttpSession s) {
        return store.execute(s, p -> p);
    }

    String id() {
        return UUID.randomUUID().toString();
    }

    void advance(MockHttpSession s, long ms) {
        store.execute(s, p -> {
            p.game.clock += ms;
            return true;
        });
    }

    @Test
    void materialsConserveAndPersistAcrossSessions() {
        var s = account();
        assertThat(data(s).operation.warehouse.get("COFFEE_BEANS")).isEqualTo(24);
        String request = id();
        transfer(s, "WITHDRAW", "COFFEE_BEANS", request);
        transfer(s, "WITHDRAW", "COFFEE_BEANS", request);
        assertThat(data(s).operation.carried.amount).isEqualTo(8);
        transfer(s, "DROP", null, id());
        assertThat(data(s).operation.ground.amount).isEqualTo(8);
        var reloaded = new MockHttpSession();
        reloaded.setAttribute("userId", s.getAttribute("userId"));
        var p = MyBatisTestSupport.players(jdbc, new ObjectMapper()).execute(reloaded, x -> x);
        assertThat(p.operation.ground.x).isEqualTo(1040);
        assertThat(p.operation.ground.amount + p.operation.warehouse.get("COFFEE_BEANS")).isEqualTo(
            24
        );
        transfer(s, "PICKUP", null, id());
        transfer(s, "REFILL", "COFFEE_BEANS", id());
        assertThat(data(s).operation.devices.get("COFFEE_BEANS").amount).isEqualTo(8);
        assertThat(data(s).operation.warehouse.get("COFFEE_BEANS")).isEqualTo(16);
        assertThat(data(s).operation.carried).isNull();
        assertThat(data(account()).operation.devices.get("COFFEE_BEANS").amount).isZero();
    }

    @Test
    void capacityAndBalancesAreAtomicAndBranchIndependent() throws Exception {
        var s = account();
        String request = id();
        try (var executor = Executors.newFixedThreadPool(2)) {
            var a = executor.submit(() -> transfer(s, "UPGRADE", "COFFEE_BEANS", request));
            var b = executor.submit(() -> transfer(s, "UPGRADE", "COFFEE_BEANS", request));
            a.get();
            b.get();
        }
        assertThat(data(s).wallet.coins).isEqualTo(800);
        assertThat(data(s).operation.devices.get("COFFEE_BEANS").capacity).isEqualTo(12);
        assertThat(data(s).operation.devices.get("COFFEE_BEANS").amount).isZero();
        store.execute(s, p -> {
            p.runId = "";
            return true;
        });
        new BranchService(store).enter(s, "OLD_STREET");
        assertThat(data(s).wallet.coins).isEqualTo(800);
        assertThat(data(s).operation.devices).isEmpty();
        new BranchService(store).enter(s, "VALLEY_TOWN");
        assertThat(data(s).operation.devices.get("COFFEE_BEANS").level).isEqualTo(2);
    }

    @Test
    void dailyCycleClosesAndSuppliesOnlyOnce() {
        var s = account();
        assertThatThrownBy(() -> runs.next(s, "test-operation")).hasMessageContaining("暂停");
        ops.openBusiness(s, "test-operation");
        var first = runs.next(s, "test-operation");
        runs.accept(s, "test-operation", first.orderId());
        assertThatThrownBy(() -> runs.settle(s, "test-operation")).hasMessageContaining("清场");
        assertThatThrownBy(() -> transfer(s, "UPGRADE", "COFFEE_BEANS", id())).hasMessageContaining(
            "营业前"
        );
        store.execute(s, p -> {
            p.operation.elapsed = 300000;
            return true;
        });
        ops.snapshot(s, "test-operation");
        assertThat(data(s).operation.phase).isEqualTo("CLOSING");
        assertThatThrownBy(() ->
            runs.accept(s, "test-operation", first.orderId())
        ).hasMessageContaining("打烊");
        advance(s, 90001);
        ops.snapshot(s, "test-operation");
        assertThat(data(s).operation.phase).isEqualTo("SETTLEMENT");
        ops.confirm(s, "test-operation", 1);
        ops.confirm(s, "test-operation", 1);
        var p = data(s);
        assertThat(p.game.day).isEqualTo(2);
        assertThat(p.operation.phase).isEqualTo("PREPARING");
        assertThat(p.operation.warehouse.get("COFFEE_BEANS")).isEqualTo(48);
        assertThat(p.wallet.coins).isEqualTo(1000);
        assertThat(
            jdbc.queryForObject(
                "SELECT COUNT(*) FROM branch_daily_record WHERE user_id=?",
                Integer.class,
                p.wallet.user
            )
        ).isEqualTo(1);
    }

    @SuppressWarnings("unchecked")
    @Test
    void productionConsumesRealStocksAndCannotMintRewards() {
        var s = account();
        transfer(s, "WITHDRAW", "COFFEE_BEANS", id());
        transfer(s, "REFILL", "COFFEE_BEANS", id());
        ops.openBusiness(s, "test-operation");
        var order = runs.next(s, "test-operation");
        runs.accept(s, "test-operation", order.orderId());
        assertThatThrownBy(() ->
            runs.serve(s, "test-operation", order.orderId(), new DrinkComposition(1, true, false))
        ).hasMessageContaining("实际制作");
        String cup = (String) (
            (Map<String, Object>) ops.cup(
                s,
                "test-operation",
                new OperationsService.Production(id(), null, null, 0, "PLAYER")
            )
        ).get("cupId");
        var process = new OperationsService.Production(id(), cup, "coffee", 0, null);
        ops.process(s, "test-operation", process, "PROCESS");
        ops.process(s, "test-operation", process, "PROCESS");
        assertThat(data(s).operation.devices.get("COFFEE_BEANS").amount).isEqualTo(7);
        assertThatThrownBy(() ->
            ops.process(
                s,
                "test-operation",
                new OperationsService.Production(id(), cup, null, 0, null),
                "COLLECT"
            )
        ).hasMessageContaining("尚未完成");
        advance(s, 3100);
        ops.process(
            s,
            "test-operation",
            new OperationsService.Production(id(), cup, null, 0, null),
            "COLLECT"
        );
        transfer(s, "WITHDRAW", "WATER", id());
        transfer(s, "REFILL", "WATER", id());
        ops.process(
            s,
            "test-operation",
            new OperationsService.Production(id(), cup, "water", 0, null),
            "PROCESS"
        );
        advance(s, 1300);
        ops.process(
            s,
            "test-operation",
            new OperationsService.Production(id(), cup, null, 0, null),
            "COLLECT"
        );
        var response = runs.serve(
            s,
            "test-operation",
            order.orderId(),
            new DrinkComposition(0, false, false, "NONE", false, cup)
        );
        assertThat(response.result()).isEqualTo("PERFECT");
        assertThat(data(s).wallet.coins).isEqualTo(1012);
        assertThatThrownBy(() ->
            runs.serve(
                s,
                "test-operation",
                order.orderId(),
                new DrinkComposition(1, true, false, "NONE", false, cup)
            )
        ).hasMessageContaining("未接单");
    }

    @Test
    void syrupTypesStayIndependentAndPartialRefillKeepsRemainder() {
        var session = account();
        transfer(session, "WITHDRAW", "CARAMEL_SYRUP", id());
        assertThatThrownBy(() ->
            transfer(session, "REFILL", "VANILLA_SYRUP", id())
        ).hasMessageContaining("不匹配");
        assertThat(data(session).operation.warehouse.get("VANILLA_SYRUP")).isEqualTo(12);
        transfer(session, "REFILL", "CARAMEL_SYRUP", id());
        assertThat(data(session).operation.devices.get("CARAMEL_SYRUP").amount).isEqualTo(6);
        transfer(session, "WITHDRAW", "WATER", id());
        store.execute(session, p -> {
            p.operation.devices.get("WATER").amount = 8;
            return true;
        });
        transfer(session, "REFILL", "WATER", id());
        var state = data(session);
        assertThat(state.operation.carried.amount).isEqualTo(8);
        assertThat(state.operation.devices.get("WATER").amount).isEqualTo(10);
        assertThat(
            state.operation.carried.amount +
                state.operation.devices.get("WATER").amount +
                state.operation.warehouse.get("WATER")
        ).isEqualTo(38);
    }

    @Test
    void legacyIncomeIsNotAddedTwiceDuringLazyMigration() throws Exception {
        var user = MyBatisTestSupport.accounts(jdbc).register(
            "legacy" + UUID.randomUUID().toString().replace("-", "").substring(0, 12),
            "test-only-password",
            "test-only-password"
        );
        var old = new PlayerStore.PlayerData();
        old.wallet.coins = 700;
        old.wallet.ownedSkins.add("CARAMEL");
        old.game.money = 280;
        jdbc.update(
            "INSERT INTO cafe_progress VALUES(?,?)",
            user.id(),
            new ObjectMapper().writeValueAsString(old)
        );
        var session = new MockHttpSession();
        session.setAttribute("userId", user.id());
        var migrated = data(session);
        assertThat(migrated.wallet.coins).isEqualTo(700);
        assertThat(migrated.game.money).isEqualTo(280);
        assertThat(migrated.wallet.ownedSkins).contains("CARAMEL");
        assertThat(
            MyBatisTestSupport.players(jdbc, new ObjectMapper())
                .execute(session, p -> p)
                .wallet.coins
        ).isEqualTo(700);
    }

    @Test
    void oldStreetNeverRunsValleyCycleEvenAfterReloadAndBranchSwitch() {
        var s = account();
        int beans = data(s).operation.warehouse.get("COFFEE_BEANS");
        runs.release(s, "test-operation");
        new BranchService(store).enter(s, "OLD_STREET");
        String run = ((Map<?, ?>) runs.open(s, 0)).get("runId").toString();
        runs.start(s, run);
        store.execute(s, p -> {
            p.operation.phase = "CLOSING";
            p.operation.elapsed = 99999999;
            return true;
        });
        var live = (Map<?, ?>) ops.snapshot(s, run);
        assertThat(live.get("phase")).isEqualTo("CONTINUOUS");
        assertThat(live.get("dailyCycle")).isEqualTo(false);
        assertThat(data(s).operation.elapsed).isZero();
        assertThat(data(s).operation.devices).isEmpty();
        Order order = runs.next(s, run);
        runs.accept(s, run, order.orderId());
        assertThat(
            runs.serve(s, run, order.orderId(), order.requiredComposition()).result()
        ).isEqualTo("PERFECT");
        new ShopService(store).purchase(s, "LOTTERY_TICKET", id());
        assertThat(data(s).wallet.lotteryTickets).isEqualTo(1);
        assertThatThrownBy(() -> ops.openBusiness(s, run)).hasMessageContaining("老街无需开业");
        assertThatThrownBy(() -> ops.confirm(s, run, 1)).hasMessageContaining("老街不使用每日结算");
        runs.release(s, run);
        new BranchService(store).enter(s, "VALLEY_TOWN");
        assertThat(data(s).operation.phase).isEqualTo("PREPARING");
        assertThat(data(s).operation.warehouse.get("COFFEE_BEANS")).isEqualTo(beans);
    }

    @Test
    void oldClosedSnapshotResumesOnceWithoutSettlementOrSupply() {
        var s = account();
        runs.release(s, "test-operation");
        new BranchService(store).enter(s, "OLD_STREET");
        store.execute(s, p -> {
            p.game.open = false;
            p.operation.phase = "SETTLEMENT";
            return true;
        });
        String run = ((Map<?, ?>) runs.open(s, 0)).get("runId").toString();
        runs.start(s, run);
        int day = data(s).game.day;
        runs.start(s, run);
        assertThat(data(s).game.day).isEqualTo(day);
        assertThat(data(s).game.open).isTrue();
        assertThat(data(s).operation.phase).isEqualTo("CONTINUOUS");
        assertThat(data(s).wallet.coins).isEqualTo(1000);
        assertThat(data(s).operation.warehouse).isEmpty();
    }
}
