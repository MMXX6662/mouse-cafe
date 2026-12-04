package com.mousecafe.service;

import static org.assertj.core.api.Assertions.*;

import com.mousecafe.config.BranchConfig;
import com.mousecafe.config.ShopItemConfig;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class RobotPurchaseTest {

    @Test
    void permanentSpecialChargesOnceAndDoesNotGrantTickets() {
        var shop = new ShopService();
        var s = new MockHttpSession();
        s.setAttribute("userId", 1L);
        var w = ShopService.wallet(s);
        w.coins = 8000;
        shop.purchase(s, "AI_ROBOT_ASSISTANT", "robot-buy-001");
        assertThat(w.coins).isZero();
        assertThat(w.purchasedUpgrades).contains("AI_ROBOT_ASSISTANT");
        assertThat(w.lotteryTickets).isZero();
        shop.purchase(s, "AI_ROBOT_ASSISTANT", "robot-buy-001");
        assertThat(w.coins).isZero();
        assertThatThrownBy(() ->
            shop.purchase(s, "AI_ROBOT_ASSISTANT", "robot-buy-002")
        ).hasMessageContaining("已经拥有");
        var other = new MockHttpSession();
        other.setAttribute("userId", 2L);
        assertThat(ShopService.wallet(other).purchasedUpgrades).doesNotContain(
            "AI_ROBOT_ASSISTANT"
        );
        assertThatThrownBy(() ->
            shop.purchase(other, "AI_ROBOT_ASSISTANT", "robot-buy-003")
        ).hasMessageContaining("金币不足");
    }

    @Test
    void robotIsPermanentAndCapacityRestrictsDeployment() {
        var item = ShopItemConfig.find("AI_ROBOT_ASSISTANT");
        assertThat(item.category()).isEqualTo("SPECIAL");
        assertThat(item.purchaseType()).isEqualTo("PERMANENT");
        assertThat(item.price()).isEqualTo(8000);
        assertThat(BranchConfig.get("OLD_STREET").aiEmployeeCapacity()).isEqualTo(1);
        assertThat(BranchConfig.get("VALLEY_TOWN").aiEmployeeCapacity()).isEqualTo(1);
        BranchConfig.get("OLD_STREET").validate(1, 1, 1, 0, 1);
        assertThatThrownBy(() ->
            BranchConfig.get("OLD_STREET").validate(1, 1, 1, 0, 2)
        ).hasMessageContaining("容量");
    }
}
