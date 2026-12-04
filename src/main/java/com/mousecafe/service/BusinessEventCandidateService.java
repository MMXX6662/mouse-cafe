package com.mousecafe.service;

import com.mousecafe.config.BusinessEventConfig;
import com.mousecafe.model.BusinessEvent;
import java.util.*;
import org.springframework.stereotype.Service;

@Service
public class BusinessEventCandidateService {

    public List<BusinessEvent> buildCandidates(ShopService.Wallet w) {
        var result = new ArrayList<>(BusinessEventConfig.EVENTS.subList(0, 3));
        var recipes = ShopService.availableRecipes(w);
        if (recipes.contains("AMERICANO")) result.add(BusinessEventConfig.find("AMERICANO_RUSH"));
        if (recipes.contains("LATTE")) result.add(BusinessEventConfig.find("LATTE_RUSH"));
        if (w.purchasedUpgrades.contains("SYRUP") && recipes.contains("CARAMEL_LATTE")) result.add(
            BusinessEventConfig.find("CARAMEL_DAY")
        );
        if (
            w.purchasedUpgrades.contains("ICE") &&
            recipes.stream().anyMatch(x -> x.startsWith("ICED_"))
        ) result.add(BusinessEventConfig.find("ICED_DRINK_DAY"));
        return List.copyOf(result);
    }
}
