export const recipes = {
    AMERICANO: ["美式", "1 份浓缩 + 热水"],
    LATTE: ["拿铁", "1 份浓缩 + 牛奶"],
    CARAMEL_LATTE: ["焦糖拿铁", "1 份浓缩 + 牛奶 + 焦糖糖浆"],
    VANILLA_LATTE: ["香草拿铁", "1 份浓缩 + 牛奶 + 香草糖浆"],
    ICED_AMERICANO: ["冰美式", "美式 + 冰块"],
    ICED_LATTE: ["冰拿铁", "拿铁 + 冰块"],
};
export const recipeName = (id) => recipes[id]?.[0] || "未知饮品";
export function sameComposition(a, b) {
    return (
        a.espressoShots === b.espressoShots &&
        a.hotWater === b.hotWater &&
        a.milk === b.milk &&
        (a.syrup || "NONE") === (b.syrup || "NONE") &&
        !!a.ice === !!b.ice
    );
}
