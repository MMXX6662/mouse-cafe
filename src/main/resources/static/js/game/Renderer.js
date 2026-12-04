import { EQUIPMENT_ART } from "./Machine.js";
import {
    ASSETS,
    WINDOW,
    CUP_RENDER_WIDTH,
    CUP_RENDER_HEIGHT,
    cupAnchorX,
    cupAnchorY,
    DEBUG,
} from "./AssetConfig.js";
import { CanvasViewport } from "./CanvasViewport.js";
import { t } from "../menu/I18n.js";
import { drawCustomers } from "./CustomerRenderer.js";
import { ValleyCamera } from "./ValleyCamera.js";
import { drawValley } from "./ValleyRenderer.js";
export class Renderer {
    constructor(canvas) {
        this.ctx = canvas.getContext("2d");
        this.viewport = new CanvasViewport(canvas);
        this.camera = new ValleyCamera();
    }
    draw(g) {
        const c = this.ctx,
            a = g.assets;
        if (!a) return;
        this.viewport.sync();
        c.clearRect(0, 0, 1280, 720);
        if (g.scene?.valley) {
            c.save();
            this.camera.apply(c, g.player);
            drawValley(this, g);
            c.restore();
            return;
        }
        const bg = g.scene?.background || ASSETS.background;
        const scale = Math.max(1280 / bg.source[2], 720 / bg.source[3]);
        a.draw(
            c,
            bg,
            (1280 - bg.source[2] * scale) / 2,
            (720 - bg.source[3] * scale) / 2,
            bg.source[2] * scale,
            bg.source[3] * scale,
        );
        drawCustomers(this, g, false);
        for (const p of g.platforms) {
            if (p.kind === "floor" || p.kind === "step" || p.kind === "service") continue;
            const art =
                p.kind === "crate"
                    ? ASSETS.platforms.crate
                    : p.kind === "upper"
                      ? ASSETS.platforms.upper
                      : ASSETS.platforms.lower;
            a.draw(c, art, p.x, p.y, p.width, p.kind === "crate" ? p.height : 30);
        }
        a.draw(c, ASSETS.platforms.stairs, 718, 155, 130, 156);
        for (const o of g.objects) {
            if (o.type === "window") continue;
            // Move artwork only; standing surfaces and interaction heights stay stable.
            const visualOffset = 7;
            c.save();
            c.translate(0, visualOffset);
            c.save();
            c.fillStyle = "#30201530";
            c.beginPath();
            c.ellipse(o.x, o.y - 2, o.spriteWidth * 0.43, 5, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
            if (o.artId) {
                const img = g.equipmentImages?.[o.artId];
                if (img)
                    c.drawImage(
                        img,
                        ...EQUIPMENT_ART[o.artId].source,
                        o.spriteX,
                        o.spriteY,
                        o.spriteWidth,
                        o.spriteHeight,
                    );
            } else
                a.draw(
                    c,
                    ASSETS.machines[o.type],
                    o.spriteX,
                    o.spriteY,
                    o.spriteWidth,
                    o.spriteHeight,
                );

            if (["coffee", "water", "milk"].includes(o.type))
                for (const [index, slot] of o.slots.entries()) {
                    const slotX = o.x + (o.secondSlot ? (index === 0 ? -36 : 36) : 0);
                    const barWidth = o.secondSlot ? 60 : 80;
                    c.fillStyle = "#35261f";
                    if (slot.state === "IDLE" && !o.secondSlot) continue;
                    c.fillRect(slotX - barWidth / 2, o.spriteY - 16, barWidth, 7);
                    c.fillStyle = slot.state === "READY" ? "#9cb979" : "#dba75a";
                    c.fillRect(slotX - barWidth / 2, o.spriteY - 16, barWidth * slot.progress, 7);
                    if (slot.cup) this.cup(g, slot.cup, slotX, o.y - 12);
                    if (slot.state === "WORKING") {
                        const phase = (g.clock % 800) / 800;
                        c.save();
                        c.strokeStyle = "#f7e6c799";
                        c.lineWidth = 2;
                        for (let i = -1; i <= 1; i++) {
                            c.beginPath();
                            c.moveTo(slotX + i * 7, o.y - 34);
                            c.quadraticCurveTo(
                                slotX + i * 7 + Math.sin(phase * Math.PI * 2) * 3,
                                o.y - 43,
                                slotX + i * 7,
                                o.y - 48 - phase * 4,
                            );
                            c.stroke();
                        }
                        c.restore();
                    }
                }
            c.restore();
        }
        g.robotSystem?.draw(c);
        const p = g.player;
        const art = p.animation.frame,
            h = 66,
            w = (h * art.source[2]) / art.source[3];
        c.save();
        c.translate(p.x, p.y);
        c.scale(p.direction.x < 0 ? -1 : 1, 1);
        if (g.skinLoader) g.skinLoader.draw(c, art, -w * art.anchorX, -h * art.anchorY, w, h, a);
        else a.draw(c, art, -w * art.anchorX, -h * art.anchorY, w, h);
        c.restore();
        g.effects?.draw(c, p.x, p.y, h, g.skin?.effectType === "RAINBOW_FLOW");
        // Held poses already include a cup. The fixed-size icon shows its actual contents.
        if (p.heldItem) {
            this.cup(g, p.heldItem, p.x, p.y - 77);
        }
        // Foreground is a 9px overlay, not a collider or another platform.
        a.draw(
            c,
            ASSETS.cups.windowSill,
            WINDOW.x + 47,
            WINDOW.sillY,
            WINDOW.width - 86,
            WINDOW.sillHeight,
        );
        if (DEBUG) this.debug(g);
        if (p.interactionTarget) {
            c.strokeStyle = "#f5d98b";
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(p.x, p.y + 2, 21, 5, 0, 0, Math.PI * 2);
            c.stroke();
        }
    }
    debug(g) {
        const c = this.ctx;
        c.save();
        c.lineWidth = 1;
        c.strokeStyle = "#00ffff";
        const p = g.player;
        c.strokeRect(p.x - p.width / 2, p.y - p.height, p.width, p.height);
        for (const q of g.platforms) c.strokeRect(q.x, q.y, q.width, q.height);
        c.strokeStyle = "#ff65cc";
        c.strokeRect(WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height);
        for (const o of g.objects) {
            c.strokeRect(o.collisionX, o.collisionY, o.collisionWidth, o.collisionHeight);
            c.strokeRect(
                o.collisionX - o.interactionRange,
                o.y - 20,
                o.collisionWidth + 2 * o.interactionRange,
                40,
            );
            c.fillStyle = "#ff65cc";
            c.fillRect(o.x - 2, o.y - 2, 4, 4);
        }
        c.fillStyle = "#00ffff";
        c.fillRect(p.x - 2, p.y - 2, 4, 4);
        c.restore();
    }
    cup(g, cup, x, y) {
        const key =
            cup.espressoShots === 1
                ? cup.hotWater && !cup.milk
                    ? "AMERICANO"
                    : cup.milk && !cup.hotWater
                      ? "LATTE"
                      : "ESPRESSO"
                : "EMPTY";
        const art = g.skin?.cups[key] || ASSETS.cups[key];
        if (g.skinLoader)
            g.skinLoader.draw(
                this.ctx,
                art,
                x - CUP_RENDER_WIDTH * cupAnchorX,
                y - CUP_RENDER_HEIGHT * cupAnchorY,
                CUP_RENDER_WIDTH,
                CUP_RENDER_HEIGHT,
                g.assets,
            );
        else
            g.assets.draw(
                this.ctx,
                art,
                x - CUP_RENDER_WIDTH * cupAnchorX,
                y - CUP_RENDER_HEIGHT * cupAnchorY,
                CUP_RENDER_WIDTH,
                CUP_RENDER_HEIGHT,
            );
        if (cup.hotWater && cup.milk) this.label("配方错误", x, y - 25);
    }
    label(text, x, y) {
        text = t(text);
        const c = this.ctx;
        c.font = "13px Microsoft YaHei";
        c.textAlign = "center";
        const w = c.measureText(text).width + 16;
        c.fillStyle = "#302018dc";
        c.fillRect(x - w / 2, y - 13, w, 20);
        c.fillStyle = "#f6e4c2";
        c.fillText(text, x, y + 1);
    }
}
