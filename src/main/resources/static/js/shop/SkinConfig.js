const base = "/assets/cafe/鼠鼠皮肤/";
export const SkinConfig = [
    ["CARAMEL", "焦糖学徒", "COMMON", null, "NONE"],
    ["FOREST", "森野邮差", "RARE", null, "NONE"],
    ["SEA", "海盐水手", "BLUE", null, "NONE"],
    ["GILDED", "鎏金首席咖啡师", "EPIC", "GILDED_CUP", "NONE"],
    ["MOON", "星月魔法师", "EXCELLENT", "STAR_MOON_CUP", "NONE"],
    ["RAINBOW", "虹彩流光调饮师", "RAINBOW", "RAINBOW_FLOW_CUP", "RAINBOW_FLOW"],
].map(([id, displayName, rarity, cupSkinId, effectType]) => ({
    id,
    displayName,
    rarity,
    cupSkinId,
    effectType,
    previewImage: base + displayName + ".png",
    animationSet: base + displayName + "动作/",
}));
export const AnimationFiles = {
    IDLE: ["待机", 2, 0.4],
    RUN: ["移动", 4, 0.1],
    JUMP_START: ["跳跃", 1, 0.14],
    JUMP_APEX: ["跳跃", 1, 0.14, 2],
    FALL: ["跳跃", 1, 0.14, 3],
    HOLD_IDLE: ["持杯待机", 2, 0.4],
    HOLD_RUN: ["持杯移动", 4, 0.1],
    INTERACT: ["交互", 2, 0.15],
};
// Populate the four paths when original theme cup PNGs are supplied. Null uses the original cup.
export const CupSkinConfig = {
    GILDED_CUP: { empty: null, espresso: null, americano: null, latte: null },
    STAR_MOON_CUP: { empty: null, espresso: null, americano: null, latte: null },
    RAINBOW_FLOW_CUP: {
        empty: null,
        espresso: null,
        americano: null,
        latte: null,
    },
};
export const DefaultSkin = {
    id: "DEFAULT",
    displayName: "初始造型",
    rarity: "COMMON",
    cupSkinId: null,
    effectType: "NONE",
};
export const skinById = (id) => SkinConfig.find((s) => s.id === id) || DefaultSkin;
