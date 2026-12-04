import { ASSETS } from "./AssetConfig.js";
import { drawCustomers } from "./CustomerRenderer.js";
import { MATERIAL_NAMES } from "./ValleyScene.js";
export const MATERIAL_ART = {
    COFFEE_BEANS: "咖啡豆",
    WATER: "水桶",
    CARAMEL_SYRUP: "焦糖糖浆瓶",
    VANILLA_SYRUP: "香草糖浆瓶",
};
export function drawValley(renderer, g) {
    const c = renderer.ctx,
        a = g.valleyAssets,
        op = g.operations.state;
    a.draw(c, "山谷小镇背景", 0, 0, 1280, 720);
    drawCustomers(renderer, g, true);
    a.draw(c, "主操作长台", 350, 500, 400, 60);
    a.draw(c, "中型设备台", 750, 500, 145, 60);
    for (const [index, material] of Object.keys(MATERIAL_ART).entries()) {
        const x = 435 + index * 145;
        a.draw(c, "货架", x - 55, 102, 110, 133);
        a.draw(c, MATERIAL_ART[material], x - 17, 170, 34, 38);
    }
    for (const m of g.objects) {
        if (m.type === "window") continue;
        if (m.artId && g.equipmentImages[m.artId]) {
            const img = g.equipmentImages[m.artId];
            const art = g.equipmentArt[m.artId];
            c.drawImage(img, ...art.source, m.spriteX, m.spriteY, m.spriteWidth, m.spriteHeight);
        } else
            g.assets.draw(
                c,
                ASSETS.machines[m.type],
                m.spriteX,
                m.spriteY,
                m.spriteWidth,
                m.spriteHeight,
            );
        for (const [index, slot] of m.slots.entries())
            if (slot.state !== "IDLE") {
                const x = m.x + (m.secondSlot ? (index ? 20 : -20) : 0);
                c.fillStyle = "#342218";
                c.fillRect(x - 20, m.spriteY - 10, 40, 5);
                c.fillStyle = slot.state === "READY" ? "#9ec17d" : "#dfbc72";
                c.fillRect(x - 20, m.spriteY - 10, 40 * slot.progress, 5);
                if (slot.cup) renderer.cup(g, slot.cup, x, 498);
            }
    }
    a.draw(c, op?.phase === "OPEN" ? "营业中营业牌" : "休息中营业牌", 1180, 511, 42, 51);
    const ground = op?.ground;
    if (ground) {
        a.draw(c, MATERIAL_ART[ground.material], ground.x - 14, ground.y - 30, 28, 30);
    }
    g.robotSystem.draw(c);
    const p = g.player,
        material = op?.carried;
    const carryAction =
        performance.now() < (g.operations.poseUntil || 0) ? g.operations.pose : null;
    if (material || carryAction) {
        let pose =
            carryAction ||
            (!p.grounded
                ? p.velocityY < -100
                    ? "抱物起跳第1帧"
                    : p.velocityY > 100
                      ? "抱物起跳第2帧"
                      : "抱物起跳第3帧"
                : p.moving
                  ? ["抱物行走1帧", "抱物行走2帧", "抱物行走3帧", "抱物行走第4帧"][
                        Math.floor(p.walkTime / 0.12) % 4
                    ]
                  : "抱物站立鼠鼠");
        const art = a.images.get(pose),
            height = 66,
            width = (height * art.source[2]) / art.source[3];
        c.save();
        c.translate(p.x, p.y);
        c.scale(p.direction.x, 1);
        a.draw(c, pose, -width * 0.55, -height, width, height);
        if (material) a.draw(c, MATERIAL_ART[material.material], 13, -38, 22, 25);
        c.restore();
    } else {
        const art = p.animation.frame,
            height = 66,
            width = (height * art.source[2]) / art.source[3];
        c.save();
        c.translate(p.x, p.y);
        c.scale(p.direction.x, 1);
        g.skinLoader.draw(
            c,
            art,
            -width * art.anchorX,
            -height * art.anchorY,
            width,
            height,
            g.assets,
        );
        c.restore();
    }
    g.effects?.draw(c, p.x, p.y, 66, g.skin?.effectType === "RAINBOW_FLOW");
    if (p.heldItem) renderer.cup(g, p.heldItem, p.x, p.y - 77);
}
