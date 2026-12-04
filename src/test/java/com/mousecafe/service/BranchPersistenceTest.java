package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.config.BranchConfig;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.mock.web.MockHttpSession;

@EnabledIfEnvironmentVariable(named = "MYSQL_TEST_URL", matches = ".+")
class BranchPersistenceTest {

    final JdbcTemplate jdbc = new JdbcTemplate(
        new DriverManagerDataSource(System.getenv("MYSQL_TEST_URL"), "root", "")
    );
    final PlayerStore store = MyBatisTestSupport.players(jdbc, new ObjectMapper());
    final BranchService branches = new BranchService(store);

    MockHttpSession user() {
        var u = MyBatisTestSupport.accounts(jdbc).register(
            "b" + UUID.randomUUID().toString().replace("-", "").substring(0, 16),
            "test-password",
            "test-password"
        );
        var s = new MockHttpSession();
        s.setAttribute("userId", u.id());
        return s;
    }

    @Test
    void defaultsAndLockedEntry() {
        var s = user();
        var p = store.execute(s, x -> x);
        assertThat(p.unlockedBranches).containsExactly("OLD_STREET");
        assertThat(p.currentBranchId).isEqualTo("OLD_STREET");
        assertThat(p.introStoryPlayed).isFalse();
        assertThatThrownBy(() -> branches.enter(s, "VALLEY_TOWN")).hasMessageContaining("未解锁");
        assertThatThrownBy(() -> branches.unlock(s, "VALLEY_TOWN")).hasMessageContaining(
            "金币不足"
        );
        assertThatThrownBy(() -> branches.enter(s, "INVALID")).hasMessageContaining("未知分店");
    }

    @Test
    void unlockConcurrentAndPersistent() throws Exception {
        var s = user();
        store.execute(s, p -> {
            p.wallet.coins = 10000;
            return true;
        });
        var other = new MockHttpSession();
        other.setAttribute("userId", s.getAttribute("userId"));
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> branches.unlock(s, "VALLEY_TOWN"));
            var b = pool.submit(() -> branches.unlock(other, "VALLEY_TOWN"));
            a.get();
            b.get();
        }
        branches.enter(s, "VALLEY_TOWN");
        var p = MyBatisTestSupport.players(jdbc, new ObjectMapper()).execute(other, x -> x);
        assertThat(p.wallet.coins).isEqualTo(7000);
        assertThat(p.currentBranchId).isEqualTo("VALLEY_TOWN");
        assertThat(p.unlockedBranches).containsExactlyInAnyOrder("OLD_STREET", "VALLEY_TOWN");
        assertThat(store.execute(user(), x -> x).unlockedBranches).containsExactly("OLD_STREET");
        assertThatThrownBy(() -> branches.enter(other, "SNOW_STATION")).hasMessageContaining(
            "未解锁"
        );
    }

    @Test
    void oldStoryMigratesAndCapacityEnforced() {
        var s = user();
        store.execute(s, p -> {
            p.storyViewed = true;
            return true;
        });
        jdbc.update(
            "UPDATE cafe_progress SET payload=JSON_REMOVE(payload,'$.introStoryPlayed','$.unlockedBranches','$.currentBranchId') WHERE user_id=?",
            s.getAttribute("userId")
        );
        var p = store.execute(s, x -> x);
        assertThat(p.introStoryPlayed).isTrue();
        assertThat(p.unlockedBranches).containsExactly("OLD_STREET");
        branches.validate(s, "OLD_STREET", 1, 1, 1, 2, 0);
        assertThatThrownBy(() ->
            branches.validate(s, "OLD_STREET", 2, 1, 1, 2, 0)
        ).hasMessageContaining("容量");
        assertThatThrownBy(() ->
            branches.validate(s, "OLD_STREET", 1, 1, 1, 2, 2)
        ).hasMessageContaining("容量");
        BranchConfig.get("VALLEY_TOWN").validate(2, 1, 1, 3, 1);
    }

    @Test
    void cannotSwitchLiveOrUnsettledBusiness() {
        var s = user();
        store.execute(s, p -> {
            p.unlockedBranches.add("VALLEY_TOWN");
            p.started = true;
            p.game.open = true;
            return true;
        });
        branches.enter(s, "VALLEY_TOWN");
        assertThat(store.<Integer>execute(s, p -> p.game.day).intValue()).isEqualTo(1);
        store.execute(s, p -> {
            p.runId = "test-run";
            p.lastSeen = System.currentTimeMillis();
            return true;
        });
        assertThatThrownBy(() -> branches.enter(s, "OLD_STREET")).hasMessageContaining(
            "结束当前营业"
        );
    }
}
