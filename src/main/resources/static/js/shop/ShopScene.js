import { CanvasViewport } from "../game/CanvasViewport.js";
import { Player } from "../game/Player.js";
import { PlayerAnimation } from "../game/PlayerAnimation.js";
import { InputManager } from "../game/InputManager.js";
import { ShopAssetConfig } from "./ShopAssetConfig.js";
const bossFiles = {
    idle1: "待机1",
    idle2: "待机2",
    greet1: "打招呼1",
    greet2: "打招呼2",
};
export class ShopScene {
    constructor(app) {
        this.app = app;
        this.canvas = document.getElementById("shop-canvas");
        this.ctx = this.canvas.getContext("2d");
        this.viewport = new CanvasViewport(this.canvas);
        this.input = new InputManager(this.canvas);
        this.images = {};
        this.player = new Player();
        this.player.x = 80;
        this.player.y = 575;
        this.player.grounded = true;
        this.active = false;
        this.bossTime = 0;
        this.greeting = null;
        requestAnimationFrame((t) => this.frame(t));
    }
    async load() {
        const files = {
            ...ShopAssetConfig,
            ...Object.fromEntries(
                Object.entries(bossFiles).map(([id, name]) => [
                    id,
                    "/assets/cafe/大鼠老板/" + name + ".png",
                ]),
            ),
        };
        for (const [key, path] of Object.entries(files)) {
            if (this.images[key]) continue;
            const image = new Image();
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = () => reject(new Error("商店素材加载失败：" + path));
                image.src = path;
            });
            this.images[key] = image;
        }
    }
    drawBoss() {
        const c = this.ctx;
        let key = "idle1";
        if (this.greeting !== null)
            key = this.greeting < 0.35 ? "greet1" : this.greeting < 0.8 ? "greet2" : "greet1";
        // Fixed source canvas/body anchor. Original truck counter occludes the NPC.
        c.save();
        c.beginPath();
        c.rect(292, 316, 304, 130);
        c.clip();
        c.drawImage(this.images[key], 345, 284, 226, 282);
        c.restore();
        c.save();
        c.beginPath();
        c.rect(270, 432, 370, 163);
        c.clip();
        c.drawImage(this.images.truck, 90, 130, 655, 465);
        c.restore();
    }
    frame(time) {
        const dt = Math.min((time - (this.last || time)) / 1000, 0.05);
        this.last = time;
        if (this.active) {
            const app = this.app,
                p = this.player,
                c = this.ctx;
            this.viewport.sync();
            if (!document.querySelector("dialog[open]") && !document.hidden) {
                this.bossTime += dt;
                const dir = this.greeting === null ? this.input.horizontal() : 0;
                p.x = Math.max(45, Math.min(1230, p.x + dir * p.moveSpeed * dt));
                p.moving = !!dir;
                if (dir) p.direction.x = dir;
                p.animation.update(dt, p);
                app.effects.update(dt);
                if (this.greeting !== null) {
                    this.greeting += dt;
                    if (this.greeting >= 1.15) {
                        this.greeting = null;
                        this.input.clear();
                        app.truck();
                    }
                }
            }
            c.clearRect(0, 0, 1280, 720);
            c.drawImage(this.images.background, 0, 0, 1280, 720);
            c.drawImage(this.images.truck, 90, 130, 655, 465);
            this.drawBoss();
            c.drawImage(this.images.lottery, 945, 265, 215, 325);
            const art = p.animation.frame,
                h = 100,
                w = (h * art.source[2]) / art.source[3];
            c.save();
            c.translate(p.x, p.y);
            c.scale(p.direction.x < 0 ? -1 : 1, 1);
            app.skinLoader.draw(c, art, -w * art.anchorX, -h, w, h, app.game.assets);
            c.restore();
            app.effects.draw(c, p.x, p.y, h, app.skin?.effectType === "RAINBOW_FLOW");
            const nearby =
                Math.abs(p.x - 1050) < 145 ? "lottery" : Math.abs(p.x - 460) < 125 ? "truck" : null;
            document.getElementById("shop-prompt").textContent =
                this.greeting !== null
                    ? this.app.wallet?.purchasedUpgrades?.includes("AI_ROBOT_ASSISTANT")
                        ? "那台机器人干活还顺手吧？"
                        : [
                              "最近到了一台挺机灵的小家伙。",
                              "它会自己找活干，就是价格可不便宜。",
                              "店开大以后，一个人总会忙不过来。",
                          ][Math.floor(this.bossTime) % 3]
                    : nearby === "lottery"
                      ? "[E] 使用摇奖机"
                      : nearby === "truck"
                        ? "[E] 与老板交谈"
                        : "";
            if (this.input.consumeInteraction() && this.greeting === null) {
                if (nearby === "lottery") {
                    if (!app.user) app.loginPrompt();
                    else {
                        this.active = false;
                        void app.lottery.show();
                    }
                } else if (nearby === "truck") {
                    this.input.clear();
                    this.greeting = 0;
                }
            }
        }
        requestAnimationFrame((t) => this.frame(t));
    }
    useSkin() {
        this.player.animation = new PlayerAnimation(this.app.skin.animations);
    }
}
