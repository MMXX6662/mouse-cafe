package com.mousecafe;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.model.*;
import com.mousecafe.service.*;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringJUnitConfig(com.mousecafe.config.WebConfig.class)
@WebAppConfiguration
@TestPropertySource(properties = { "db.url=${MYSQL_TEST_URL}", "db.username=root", "db.password=" })
@EnabledIfEnvironmentVariable(named = "MYSQL_TEST_URL", matches = ".+")
class GameIntegrationTest {

    MockMvc mvc;

    @Autowired
    WebApplicationContext context;

    @Autowired
    PlayerStore players;

    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
            .addFilters(new com.mousecafe.config.ReleaseConfig())
            .build();
    }

    @Autowired
    ObjectMapper json;

    @Autowired
    GameService game;

    class Client {

        MockHttpSession session = new MockHttpSession();
        String csrf,
            run = "",
            name = "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 15);

        Client() throws Exception {
            csrf = json
                .readTree(
                    mvc
                        .perform(get("/api/auth/session").session(session))
                        .andReturn()
                        .getResponse()
                        .getContentAsString()
                )
                .get("csrf")
                .asText();
        }

        MockHttpServletRequestBuilder request(String path, String body) {
            return post(path)
                .session(session)
                .header("X-CSRF-Token", csrf)
                .header("X-Run-Id", run)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        }

        JsonNode postOk(String path, String body) throws Exception {
            return json.readTree(
                mvc
                    .perform(request(path, body))
                    .andExpect(status().isOk())
                    .andReturn()
                    .getResponse()
                    .getContentAsString()
            );
        }

        Client register() throws Exception {
            var data = postOk(
                "/api/auth/register",
                "{\"username\":\"" +
                    name +
                    "\",\"password\":\"test-password-123\",\"confirmPassword\":\"test-password-123\"}"
            );
            csrf = data.get("csrf").asText();
            return this;
        }

        void open(int slot) throws Exception {
            run = postOk("/api/game/open", "{}").get("runId").asText();
        }

        JsonNode start() throws Exception {
            var state = postOk("/api/game/start-day", "");
            if (state.get("operation").get("dailyCycle").asBoolean()) postOk(
                "/api/operations/open",
                ""
            );
            if (state.get("paused").asBoolean()) postOk("/api/game/pause", "{\"paused\":false}");
            return state;
        }

        JsonNode next() throws Exception {
            players.execute(session, p -> {
                p.game.clock += 3001;
                return true;
            });
            return postOk("/api/orders/next", "");
        }

        JsonNode serve(JsonNode o) throws Exception {
            String id = o.get("orderId").asText();
            postOk("/api/orders/" + id + "/accept", "");
            return postOk("/api/orders/" + id + "/serve", o.get("requiredComposition").toString());
        }
    }

    @Test
    void pageAndModulesLoad() throws Exception {
        mvc.perform(get("/cafe"))
            .andExpect(status().isOk())
            .andExpect(
                content().string(org.hamcrest.Matchers.containsString("Bootstrap.js?v=0.9.0"))
            );
        mvc.perform(get("/js/game/Game.js")).andExpect(status().isOk());
        mvc.perform(get("/css/menu.css")).andExpect(status().isOk());
    }

    @Test
    void cheatAndTenDrawEndpointsRequireAuthenticationAndPersistResults() throws Exception {
        Client guest = new Client(),
            a = new Client().register(),
            b = new Client().register();
        mvc.perform(guest.request("/api/shop/redeem", "{\"code\":\"root\"}")).andExpect(
            status().isUnauthorized()
        );
        mvc.perform(a.request("/api/shop/redeem", "{\"code\":\"bad\"}")).andExpect(
            status().isBadRequest()
        );
        var unlocked = a.postOk("/api/shop/redeem", "{\"code\":\"root\"}");
        assertThat(unlocked.get("ownedSkins").size()).isEqualTo(6);
        assertThat(unlocked.get("lotteryTickets").asInt()).isEqualTo(10);
        var body = "{\"requestId\":\"http-batch-001\"}";
        var first = a.postOk("/api/shop/roll-ten", body);
        assertThat(first.get("results").size()).isEqualTo(10);
        assertThat(a.postOk("/api/shop/roll-ten", body)).isEqualTo(first);
        mvc.perform(b.request("/api/shop/roll-ten", body)).andExpect(status().isConflict());
    }

    @Test
    void registrationValidationDuplicateCaseLoginAndLogout() throws Exception {
        Client a = new Client().register(),
            b = new Client();
        mvc.perform(
            b.request(
                "/api/auth/register",
                "{\"username\":\"" +
                    a.name.toUpperCase() +
                    "\",\"password\":\"test-password-123\",\"confirmPassword\":\"test-password-123\"}"
            )
        ).andExpect(status().isConflict());
        mvc.perform(
            b.request(
                "/api/auth/register",
                "{\"username\":\"xx\",\"password\":\"123\",\"confirmPassword\":\"123\"}"
            )
        ).andExpect(status().isBadRequest());
        mvc.perform(
            b.request("/api/auth/login", "{\"username\":\"" + a.name + "\",\"password\":\"wrong\"}")
        ).andExpect(status().isUnauthorized());
        var login = b.postOk(
            "/api/auth/login",
            "{\"username\":\"" + a.name.toUpperCase() + "\",\"password\":\"test-password-123\"}"
        );
        b.csrf = login.get("csrf").asText();
        assertThat(login.get("user").get("username").asText()).isEqualTo(a.name);
        mvc.perform(get("/api/auth/session").session(b.session)).andExpect(status().isOk());
        b.postOk("/api/auth/logout", "");
        assertThat(b.session.isInvalid()).isTrue();
        mvc.perform(post("/api/shop/equip")).andExpect(status().isForbidden());
        mvc.perform(
            post("/api/shop/equip")
                .session(a.session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"bad\"}")
        ).andExpect(status().isForbidden());
    }

    @Test
    void guestCatalogAndUnauthorizedOperations() throws Exception {
        Client c = new Client();
        mvc.perform(get("/api/shop/catalog")).andExpect(status().isOk());
        mvc.perform(get("/api/shop/state")).andExpect(status().isOk());
        mvc.perform(c.request("/api/shop/roll", "{\"requestId\":\"guest-request\"}")).andExpect(
            status().isUnauthorized()
        );
        mvc.perform(c.request("/api/shop/equip", "{\"skinId\":\"RAINBOW\"}")).andExpect(
            status().isUnauthorized()
        );
    }

    @Test
    void purchaseTicketsIdempotenceAndIsolation() throws Exception {
        Client a = new Client().register(),
            b = new Client().register();
        assertThat(ShopService.wallet(a.session).lotteryTickets).isZero();
        mvc.perform(a.request("/api/shop/roll", "{\"requestId\":\"no-tickets\"}")).andExpect(
            status().isConflict()
        );
        players.execute(a.session, p -> {
            p.wallet.coins = 2000;
            return true;
        });
        var body = "{\"itemId\":\"LOTTERY_TICKET\",\"requestId\":\"buy-ticket-001\"}";
        var purchased = a.postOk("/api/shop/purchase", body);
        assertThat(purchased.get("coins").asLong()).isEqualTo(1600);
        assertThat(purchased.get("lotteryTickets").asInt()).isEqualTo(1);
        assertThat(a.postOk("/api/shop/purchase", body)).isEqualTo(purchased);
        var first = a.postOk("/api/shop/roll", "{\"requestId\":\"first-request\"}");
        assertThat(a.postOk("/api/shop/roll", "{\"requestId\":\"first-request\"}")).isEqualTo(
            first
        );
        assertThat(ShopService.wallet(b.session).coins).isZero();
        assertThat(ShopService.wallet(b.session).lotteryTickets).isZero();
        mvc.perform(b.request("/api/shop/purchase", body)).andExpect(status().isConflict());
    }

    @Test
    void allEquipmentAndRecipePrerequisitesAndOrderPool() throws Exception {
        Client c = new Client().register();
        players.execute(c.session, p -> {
            p.wallet.coins = 10000;
            return true;
        });
        var w = ShopService.wallet(c.session);
        for (var item : com.mousecafe.config.ShopItemConfig.ITEMS)
            if (item.category().equals("RECIPE")) {
                mvc.perform(
                    c.request(
                        "/api/shop/purchase",
                        json.writeValueAsString(
                            java.util.Map.of(
                                "itemId",
                                item.id(),
                                "requestId",
                                UUID.randomUUID().toString()
                            )
                        )
                    )
                ).andExpect(status().isConflict());
            }
        assertThat(ShopService.availableRecipes(w)).containsExactly("AMERICANO", "LATTE");
        long expected = w.coins;
        for (var item : com.mousecafe.config.ShopItemConfig.ITEMS)
            if (!item.category().equals("SPECIAL")) {
                c.postOk(
                    "/api/shop/purchase",
                    json.writeValueAsString(
                        java.util.Map.of(
                            "itemId",
                            item.id(),
                            "requestId",
                            UUID.randomUUID().toString()
                        )
                    )
                );
                expected -= item.price();
                mvc.perform(
                    c.request(
                        "/api/shop/purchase",
                        json.writeValueAsString(
                            java.util.Map.of(
                                "itemId",
                                item.id(),
                                "requestId",
                                UUID.randomUUID().toString()
                            )
                        )
                    )
                ).andExpect(status().isConflict());
            }
        w = players.execute(c.session, p -> p.wallet);
        assertThat(w.coins).isEqualTo(expected);
        assertThat(w.purchasedUpgrades).hasSize(8);
        assertThat(w.ownedRecipes).hasSize(6);
        c.open(0);
        c.start();
        var seen = new java.util.HashSet<String>();
        for (int i = 0; i < 100; i++) {
            var order = c.next();
            seen.add(order.get("drinkType").asText());
            assertThat(c.serve(order).get("result").asText()).isEqualTo("PERFECT");
        }
        assertThat(seen).containsAll(w.ownedRecipes);
        w.purchasedUpgrades.remove("ICE");
        assertThat(ShopService.availableRecipes(w)).doesNotContain("ICED_AMERICANO", "ICED_LATTE");
    }

    @Test
    void cacheHeadersCoverEntryAndNestedImports() throws Exception {
        for (String path : new String[] {
            "/cafe",
            "/",
            "/js/menu/Bootstrap.js",
            "/js/game/Cup.js",
            "/css/shop.css",
        })
            mvc.perform(get(path)).andExpect(
                header().string("Cache-Control", "no-cache, no-store, must-revalidate")
            );
    }

    @Test
    void rarityDefinitionsAndMissingFrames() throws Exception {
        assertThat(
            ShopService.SKINS.stream()
                .filter(x -> x.id().equals("GILDED"))
                .findFirst()
                .orElseThrow()
                .rarity()
        ).isEqualTo("EPIC");
        assertThat(
            ShopService.SKINS.stream()
                .filter(x -> x.id().equals("MOON"))
                .findFirst()
                .orElseThrow()
                .rarity()
        ).isEqualTo("EXCELLENT");
        String assets = mvc
            .perform(get("/api/shop/assets"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(assets)
            .contains("鎏金首席咖啡师动作/移动1.png")
            .contains(
                "鎏金首席咖啡师动作/跳跃1.png",
                "鎏金首席咖啡师动作/跳跃2.png",
                "鎏金首席咖啡师动作/跳跃3.png"
            );
    }

    @Test
    void gameRecipesAcceptPauseAndSettlement() throws Exception {
        Client c = new Client().register();
        c.open(0);
        c.start();
        JsonNode a = c.next();
        assertThat(a.get("drinkType").asText()).isEqualTo("AMERICANO");
        assertThat(c.serve(a).get("money").asInt()).isEqualTo(12);
        JsonNode b = c.next();
        assertThat(b.get("drinkType").asText()).isEqualTo("LATTE");
        assertThat(c.serve(b).get("money").asInt()).isEqualTo(28);
        var third = c.next();
        var fourth = c.next();
        c.serve(third);
        c.serve(fourth);
        long paused = c.postOk("/api/game/pause", "{\"paused\":true}").get("serverTime").asLong();
        Thread.sleep(1200);
        assertThat(c.postOk("/api/game/heartbeat", "").get("serverTime").asLong()).isEqualTo(
            paused
        );
        long earned = ShopService.wallet(c.session).coins;
        assertThat(earned).isGreaterThanOrEqualTo(52);
        mvc.perform(c.request("/api/game/end-day", "")).andExpect(status().isConflict());
        players.execute(c.session, p -> {
            p.operation.elapsed = 150000;
            return true;
        });
        c.postOk("/api/game/heartbeat", "");
        var live = c.postOk("/api/game/heartbeat", "").get("operation");
        assertThat(live.get("phase").asText()).isEqualTo("CONTINUOUS");
        assertThat(live.get("remainingSeconds").asInt()).isZero();
        assertThat(live.get("coins").asLong()).isEqualTo(earned);
        mvc.perform(c.request("/api/operations/confirm", "{\"day\":1}")).andExpect(
            status().isConflict()
        );
        mvc.perform(c.request("/api/game/end-day", "")).andExpect(status().isConflict());
        assertThat(c.start().get("day").asInt()).isEqualTo(1);
    }

    @Test
    void valleyHttpProductionUsesServerCupAndProtectsOtherAccount() throws Exception {
        var c = new Client().register();
        players.execute(c.session, p -> {
            p.unlockedBranches.add("VALLEY_TOWN");
            return true;
        });
        c.postOk("/api/branches/enter", "{\"branchId\":\"VALLEY_TOWN\"}");
        c.open(0);
        var preparing = c.postOk("/api/game/start-day", "");
        assertThat(preparing.get("operation").get("phase").asText()).isEqualTo("PREPARING");
        for (String material : java.util.List.of("COFFEE_BEANS", "WATER"))
            for (String action : java.util.List.of("WITHDRAW", "REFILL"))
                c.postOk(
                    "/api/operations/transfer",
                    json.writeValueAsString(
                        java.util.Map.of(
                            "requestId",
                            UUID.randomUUID().toString(),
                            "action",
                            action,
                            "material",
                            material
                        )
                    )
                );
        c.postOk("/api/operations/open", "");
        var order = c.next();
        String orderId = order.get("orderId").asText();
        c.postOk("/api/orders/" + orderId + "/accept", "");
        var cup = c
            .postOk(
                "/api/operations/cup",
                json.writeValueAsString(
                    java.util.Map.of("requestId", UUID.randomUUID().toString(), "owner", "PLAYER")
                )
            )
            .get("cupId")
            .asText();
        for (String machine : java.util.List.of("coffee", "water")) {
            c.postOk(
                "/api/operations/process",
                json.writeValueAsString(
                    java.util.Map.of(
                        "requestId",
                        UUID.randomUUID().toString(),
                        "cupId",
                        cup,
                        "machine",
                        machine,
                        "slot",
                        0
                    )
                )
            );
            players.execute(c.session, p -> {
                p.game.clock += 4000;
                return true;
            });
            c.postOk(
                "/api/operations/collect",
                json.writeValueAsString(
                    java.util.Map.of("requestId", UUID.randomUUID().toString(), "cupId", cup)
                )
            );
        }
        var delivered = c.postOk(
            "/api/orders/" + orderId + "/serve",
            json.writeValueAsString(
                java.util.Map.of("espressoShots", 0, "hotWater", false, "milk", false, "cupId", cup)
            )
        );
        assertThat(delivered.get("result").asText()).isEqualTo("PERFECT");
        var b = new Client().register();
        b.run = c.run;
        mvc.perform(b.request("/api/operations/state", "")).andExpect(status().isConflict());
        assertThat(players.<Long>execute(c.session, p -> p.wallet.coins)).isEqualTo(
            order.get("reward").asLong()
        );
    }

    @Test
    void valleyFirstDayEventPersistsAndCanBeRestoredWhileOldStreetHasNoForcedCycle()
        throws Exception {
        var c = new Client().register();
        players.execute(c.session, p -> {
            p.unlockedBranches.add("VALLEY_TOWN");
            return true;
        });
        c.postOk("/api/branches/enter", "{\"branchId\":\"VALLEY_TOWN\"}");
        c.open(0);
        var first = c.postOk("/api/game/start-day", "");
        assertThat(first.get("businessEvent").get("fallbackUsed").asBoolean()).isTrue();
        assertThat(first.get("paused").asBoolean()).isTrue();
        var again = c.postOk("/api/game/start-day", "");
        assertThat(again.get("businessEvent")).isEqualTo(first.get("businessEvent"));
        long user = (Long) c.session.getAttribute("userId");
        assertThat(
            new org.springframework.jdbc.core.JdbcTemplate(
                context.getBean(javax.sql.DataSource.class)
            ).queryForObject(
                "SELECT COUNT(*) FROM business_events WHERE user_id=? AND branch_id='VALLEY_TOWN' AND day_number=1",
                Integer.class,
                user
            )
        ).isEqualTo(1);
        c.postOk("/api/operations/open", "");
        var order = c.next();
        c.postOk("/api/orders/" + order.get("orderId").asText() + "/accept", "");
        players.execute(c.session, p -> {
            p.operation.phase = "CLOSING";
            p.game.closingDeadline = p.game.clock + 90000;
            return true;
        });
        var closing = c.postOk("/api/game/start-day", "");
        assertThat(closing.get("paused").asBoolean()).isFalse();
        assertThat(closing.get("operation").get("phase").asText()).isEqualTo("CLOSING");
        c.postOk("/api/game/release", "");
        c.run = "";
        c.postOk("/api/branches/enter", "{\"branchId\":\"OLD_STREET\"}");
        c.open(0);
        var old = c.postOk("/api/game/start-day", "");
        assertThat(old.has("businessEvent")).isFalse();
        assertThat(old.get("operation").get("phase").asText()).isEqualTo("CONTINUOUS");
    }
}
