package com.mousecafe.config;

import java.util.List;

/** Single catalogue for pricing, ownership and production prerequisites. */
public final class ShopItemConfig {

    private ShopItemConfig() {}

    public record Item(
        String id,
        String displayName,
        String description,
        String category,
        int price,
        String image,
        String purchaseType,
        List<String> requiredEquipmentIds,
        boolean requiresRecipeToolkit,
        String unlockType,
        String unlockTarget
    ) {}

    private static Item equipment(
        String id,
        String name,
        int price,
        String folder,
        String file,
        String description
    ) {
        return new Item(
            id,
            name,
            description,
            "EQUIPMENT",
            price,
            "/assets/cafe/升级道具/" + folder + "/" + file + ".png",
            "PERMANENT",
            List.of(),
            false,
            "EQUIPMENT",
            id
        );
    }

    private static Item recipe(
        String id,
        String name,
        int price,
        String equipment,
        String description
    ) {
        return new Item(
            id,
            name,
            description,
            "RECIPE",
            price,
            "",
            "PERMANENT",
            List.of(equipment),
            false,
            "RECIPE",
            id
        );
    }

    public static final List<Item> ITEMS = List.of(
        new Item(
            "AI_ROBOT_ASSISTANT",
            "AI咖啡机器人助手",
            "能够自主分析订单和设备状态，协助制作与配送饮品的智能店员。员工容量为 0 的分店不可部署。",
            "SPECIAL",
            8000,
            "/assets/cafe/机器人/机器人主体.png",
            "PERMANENT",
            List.of(),
            false,
            "ASSISTANT",
            "AI_ROBOT_ASSISTANT"
        ),
        equipment(
            "COFFEE_UPGRADE",
            "旧式升级咖啡机",
            120,
            "升级功能",
            "旧式升级咖啡机",
            "替换基础咖啡机，萃取时间缩短至 2.2 秒。"
        ),
        equipment(
            "DOUBLE_COFFEE",
            "双头高级咖啡机",
            600,
            "升级功能",
            "双头高级咖啡机",
            "替换低级咖啡机，两个机头可同时萃取两杯，每杯 1.6 秒，分别放杯与取杯。"
        ),
        equipment(
            "WATER_UPGRADE",
            "稳压热水机",
            180,
            "升级功能",
            "稳压热水机",
            "替换基础热水机，加热水时间缩短至 0.8 秒。"
        ),
        equipment(
            "MILK_UPGRADE",
            "高速奶泡机",
            240,
            "升级功能",
            "高速奶泡机",
            "替换基础牛奶机，加奶时间缩短至 1.3 秒。"
        ),
        equipment(
            "SYRUP",
            "糖浆机",
            280,
            "升级设备",
            "糖浆机",
            "启用风味糖浆工作台，可购买焦糖与香草配方。"
        ),
        equipment(
            "ICE",
            "小型制冰机",
            360,
            "升级设备",
            "制冰机",
            "启用加冰工作台，可购买冰饮配方。"
        ),
        equipment(
            "TOOLKIT",
            "配方工具箱",
            480,
            "升级设备",
            "配方工具箱",
            "永久工具收藏；预留高级配方条件，不直接赠送配方。"
        ),
        equipment(
            "SIGN",
            "店铺招牌灯牌",
            320,
            "升级设备",
            "店铺招牌灯牌",
            "永久装饰收藏；店铺装饰安装将在后续开放。"
        ),
        recipe("CARAMEL_LATTE", "焦糖拿铁", 80, "SYRUP", "浓缩 + 牛奶 + 焦糖糖浆。"),
        recipe("VANILLA_LATTE", "香草拿铁", 80, "SYRUP", "浓缩 + 牛奶 + 香草糖浆。"),
        recipe("ICED_AMERICANO", "冰美式", 60, "ICE", "美式 + 冰块。"),
        recipe("ICED_LATTE", "冰拿铁", 80, "ICE", "拿铁 + 冰块。"),
        new Item(
            "LOTTERY_TICKET",
            "抽奖券",
            "在商店右侧摇奖机使用，每次消耗一张。",
            "SPECIAL",
            400,
            "/assets/cafe/商店/摇奖券.png",
            "CONSUMABLE",
            List.of(),
            false,
            "TICKET",
            "LOTTERY_TICKET"
        )
    );

    public static Item find(String id) {
        return ITEMS.stream()
            .filter(i -> i.id().equals(id))
            .findFirst()
            .orElse(null);
    }
}
