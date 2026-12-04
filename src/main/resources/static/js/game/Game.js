import { PlayerAnimation } from "./PlayerAnimation.js";
import { language } from "../menu/I18n.js";
import { AssetLoader } from "./AssetLoader.js";
import { ASSETS } from "./AssetConfig.js";
import { createPlatforms } from "./World.js";
import { Player } from "./Player.js";
import { InputManager } from "./InputManager.js";
import { Renderer } from "./Renderer.js";
import { CollisionSystem } from "./CollisionSystem.js";
import { InteractionSystem } from "./InteractionSystem.js";
import { createMap, EQUIPMENT_ART } from "./Machine.js";
import { OrderManager } from "./OrderManager.js";
import { RobotSystem } from "../robot/RobotSystem.js";
import { OperationsClient } from "./OperationsClient.js";
import { ValleyAssets } from "./ValleyAssets.js";
import { ValleyCollision, MATERIAL_NAMES } from "./ValleyScene.js";

export class Game {
    constructor(api, actions = {}) {
        this.api = api;
        this.actions = actions;
        this.canvas = document.getElementById("game");
        this.input = new InputManager(this.canvas);
        this.renderer = new Renderer(this.canvas);
        this.ready = false;
        this.paused = true;
        this.ended = false;
        this.clock = Date.now();
        this.lastTime = 0;
        this.uiElapsed = 0;
        this.toastUntil = 0;
        this.reset();
        this.operations = new OperationsClient(this);
        this.equipmentArt = EQUIPMENT_ART;
        this.valleyAssets = new ValleyAssets();
        this.robotSystem = new RobotSystem(this);
        this.robotSystem.reset();
        const debugButton = document.createElement("button");
        debugButton.id = "robot-debug-button";
        debugButton.textContent = "AI 调试";
        debugButton.onclick = () => {
            this.robotSystem.debug = !this.robotSystem.debug;
            this.robotSystem.renderDebug();
        };
        document.getElementById("pause-button").after(debugButton);
        const debugPanel = document.createElement("pre");
        debugPanel.id = "robot-debug";
        debugPanel.hidden = true;
        document.querySelector(".stage").append(debugPanel);
        document.getElementById("settlement").addEventListener("cancel", (e) => e.preventDefault());
        document.getElementById("end-day").textContent = "营业牌";
        document.getElementById("end-day").onclick = () => this.operations.sign();
        const eventButton = document.createElement("button");
        eventButton.id = "business-event-button";
        eventButton.textContent = "今日事件";
        eventButton.hidden = true;
        eventButton.onclick = async () => {
            if (!this.businessEvent) return;
            await this.actions.pauseForEvent?.();
            await this.showBusinessEvent(this.businessEvent);
        };
        document.getElementById("pause-button").after(eventButton);
        document.getElementById("restart").onclick = () => this.actions.next?.();
        document.getElementById("settlement-menu").onclick = () => this.actions.home?.();

        document.getElementById("pause-button").onclick = () => this.actions.pause?.();
        requestAnimationFrame((t) => this.frame(t));
    }
    reset() {
        this.player = new Player();
        if (this.skin) this.player.animation = new PlayerAnimation(this.skin.animations);
        this.objects = (this.scene?.equipment || createMap)(this.upgrades || []);
        this.objects.forEach((o) => (o.now = () => this.clock));
        this.platforms = (this.scene?.platforms || createPlatforms)();
        this.collision = new CollisionSystem(this.platforms);
        if (this.scene?.valley) {
            this.collision = new ValleyCollision();
            this.player.x = 400;
            this.player.y = 560;
        }
        this.orders = new OrderManager(this.api, (text) => this.notify(text));
        this.orders.now = () => this.clock;
        this.orders.valley = !!this.scene?.valley;
        this.interactions = new InteractionSystem(this);
        this.money = 0;
        this.moved = false;
        this.input.clear();
        this.robotSystem?.reset();
        this.operations?.attach();
    }
    async configureEquipment(upgrades) {
        this.upgrades = upgrades || [];
        this.equipmentImages ??= {};
        const next = (this.scene?.equipment || createMap)(this.upgrades);
        for (const id of new Set(next.map((o) => o.artId).filter(Boolean))) {
            if (this.equipmentImages[id]) continue;
            const img = new Image();
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = () => reject(new Error("设备素材加载失败：" + id));
                img.src = "/assets/cafe/升级道具/" + EQUIPMENT_ART[id].file + ".png";
            });
            await img.decode();
            this.equipmentImages[id] = img;
        }
        const old = new Map(this.objects.map((o) => [o.type, o]));
        this.objects = next.map((o) => {
            const previous = old.get(o.type);
            // Upgrade appearance/configuration while preserving a cup already being processed.
            if (previous)
                for (const key of ["state", "cup", "readyAt", "activeDurationMs", "owner"])
                    o[key] = previous[key];
            if (previous?.secondSlot && o.secondSlot)
                for (const key of ["state", "cup", "readyAt", "activeDurationMs", "owner"])
                    o.secondSlot[key] = previous.secondSlot[key];
            o.now = () => this.clock;
            return o;
        });
        this.robotSystem?.bindMachines();
        this.operations?.attach();
        this.robotSystem?.robots.forEach((r) => {
            if (r.processing)
                r.processing.machine = this.objects.find((m) => m.id === r.processing.machine.id);
            if (r.target) r.target.machine = this.objects.find((m) => m.id === r.target.machine.id);
        });
    }
    notify(text) {
        document.getElementById("toast").textContent = text;
        this.toastUntil = performance.now() + 6000;
    }
    async load() {
        await this.valleyAssets.load(!!this.scene?.valley);
        if (this.assets) return;
        const status = document.getElementById("load-status");
        status.hidden = false;
        const assets = new AssetLoader();
        await assets.load((n, total) => (status.textContent = "正在加载素材 " + n + " / " + total));
        this.assets = assets;
        status.hidden = true;
    }
    async story() {
        const overlay = document.getElementById("comic-entry");
        overlay.hidden = false;
        await this.load();
        document.getElementById("story-controls").hidden = false;
        const image = document.getElementById("story-image"),
            next = document.getElementById("story-next");
        return new Promise((resolve) => {
            let index = 0;
            const show = () => {
                image.src = ASSETS.comics[index].path;
                image.alt = "背景故事 · 分镜 " + (index + 1);
                image.hidden = false;
                next.textContent = index === 5 ? "开始营业" : "继续 · " + (index + 1) + " / 6";
            };
            const enter = () => {
                overlay.hidden = true;
                document.getElementById("story-controls").hidden = true;
                this.input.clear();
                resolve();
            };
            const advance = () => {
                if (index < 5) {
                    index++;
                    show();
                } else enter();
            };
            image.onclick = advance;
            next.onclick = advance;
            document.getElementById("story-skip").onclick = enter;
            show();
        });
    }
    async start() {
        await this.load();
        const data = await this.api.post("/api/game/start-day");
        document.getElementById("settlement").close();
        this.reset();
        this.clock = data.serverTime;
        this.money = data.money;
        this.orders.restore(data);
        this.ready = true;
        this.ended = false;
        this.paused = !!data.paused;
        this.lastTime = 0;
        this.operations.apply(data.operation);
        this.operations.restoreProduction();
        document.getElementById("comic-entry").hidden = true;
        document.getElementById("day").textContent =
            "第 " +
            data.day +
            " 天" +
            (data.businessEvent ? " · " + data.businessEvent.event.displayName : "");
        this.businessEvent = data.businessEvent || null;
        document.getElementById("business-event-button").hidden = !this.businessEvent;
        document.getElementById("end-day").hidden = !this.operations.valley;
        if (
            this.businessEvent &&
            ["PREPARING", "OPEN", "CONTINUOUS"].includes(data.operation.phase)
        )
            await this.showBusinessEvent(this.businessEvent);
        this.canvas.focus();
        if (this.operations.valley && this.operations.state?.phase === "PREPARING")
            this.notify("准备完成后，到营业牌按 E 确认开业");
    }
    async showBusinessEvent(selection) {
        const d = document.createElement("dialog");
        d.className = "menu-dialog paper-panel business-event";
        d.innerHTML =
            '<small>今日经营事件</small><h2></h2><p class="event-description"></p><p class="event-effect"></p><p class="event-reason"></p><p class="event-source"></p><p class="form-error"></p><button class="primary-button">继续游戏</button>';
        d.querySelector("h2").textContent = selection.event.displayName;
        d.querySelector(".event-description").textContent = selection.event.description;
        const event = selection.event;
        const effects = {
            SPAWN: "顾客到达间隔 ×",
            PATIENCE: "顾客耐心 ×",
            COINS: "成功订单金币 ×",
            WEIGHT: "对应饮品出现权重 ×",
        };
        d.querySelector(".event-effect").textContent =
            (effects[event.effectType] || "事件系数 ×") + event.value;
        d.querySelector(".event-reason").textContent =
            language() === "en" && !selection.fallbackUsed
                ? "Chosen using your previous day’s business data."
                : selection.reason;
        d.querySelector(".event-source").textContent = selection.fallbackUsed
            ? "本日使用本地经营安排"
            : "智能经营事件";
        document.body.append(d);
        d.oncancel = (e) => e.preventDefault();
        d.showModal();
        return new Promise((resolve) => {
            d.querySelector("button").onclick = async () => {
                const button = d.querySelector("button");
                button.disabled = true;
                try {
                    const state = await this.api.post("/api/game/pause", {
                        paused: false,
                    });
                    this.clock = state.serverTime;
                    this.paused = false;
                    this.lastTime = 0;
                    d.remove();
                    resolve();
                } catch (e) {
                    d.querySelector(".form-error").textContent = e.message;
                    button.disabled = false;
                }
            };
        });
    }
    frame(time) {
        const dt = Math.min((time - (this.lastTime || time)) / 1000, 0.05);
        this.lastTime = time;
        if (this.ready && !this.ended && !this.paused) {
            this.clock += dt * 1000;
            this.effects?.update(dt);
            if (!document.querySelector("dialog[open]"))
                this.player.update(dt, this.input, this.collision);
            if (this.player.moving) this.moved = true;
            for (const o of this.objects) o.update();
            const phase = this.operations.state?.phase;
            if (!this.operations.valley || phase === "OPEN" || phase === "CLOSING")
                this.orders.update(dt, !this.operations.valley || phase === "OPEN");
            this.player.interactionTarget = this.interactions.nearest();
            if (this.input.consumeInteraction())
                void this.interactions.interact(this.player.interactionTarget);
            if (this.input.consumeDrop() && this.operations.valley)
                void this.operations.transfer("DROP");
            if (this.input.consumeInspect()) this.operations.inspect(this.player.interactionTarget);
            if (!this.operations.valley || phase === "OPEN" || phase === "CLOSING")
                this.robotSystem.update(dt);
        }
        if (this.assets && !document.querySelector(".stage").hidden) this.renderer.draw(this);
        this.uiElapsed += dt;
        if (this.uiElapsed >= 0.1) {
            this.updateUI();
            this.uiElapsed = 0;
        }
        requestAnimationFrame((t) => this.frame(t));
    }
    updateUI() {
        document.getElementById("money").textContent = this.money;
        document.getElementById("held").textContent = this.operations.state?.carried
            ? MATERIAL_NAMES[this.operations.state.carried.material] +
              " ×" +
              this.operations.state.carried.amount
            : this.player.heldItem?.name || "空手";
        document.getElementById("interaction").textContent =
            this.ended || this.paused
                ? ""
                : this.interactions.prompt(this.player.interactionTarget);
        if (performance.now() > this.toastUntil) document.getElementById("toast").textContent = "";
        this.orders.render();
        if (this.operations.valley && this.operations.state?.phase === "PREPARING")
            document.getElementById("orders").textContent = "准备完成后，到营业牌确认开业。";
        this.robotSystem?.renderDebug();
        document.getElementById("end-day").disabled =
            !this.ready || this.paused || this.operations.state?.phase !== "PREPARING";
    }
    async endDay(show = true) {
        if (!this.ready || this.ending) return false;
        this.paused = true;
        this.ended = true;
        this.robotSystem.dispose();
        this.ending = true;
        this.input.clear();
        const dialog = document.getElementById("settlement");
        if (show && !dialog.open) dialog.showModal();
        document.getElementById("summary").textContent = "正在结算…";
        document.getElementById("retry-settle").hidden = true;

        document.getElementById("restart").disabled = true;
        document.getElementById("settlement-menu").disabled = true;
        try {
            const data = await this.api.post("/api/game/end-day"),
                r = data.record;
            this.settlementDay = r.day;
            document.getElementById("summary").textContent =
                "第 " +
                r.day +
                " 天\n今日收入：" +
                r.revenue +
                " 金币\n当前金币：" +
                data.coins +
                "\n完成：" +
                r.completedOrders +
                " 单\n失败：" +
                r.failedOrders +
                " 单\n满意度：" +
                r.satisfaction +
                "%";
            this.actions.settled?.(data.coins);
            document.getElementById("restart").disabled = false;
            document.getElementById("settlement-menu").disabled = false;
            return true;
        } catch (e) {
            document.getElementById("summary").textContent =
                "结算失败：" + e.message + "。请重试。";
            document.getElementById("retry-settle").hidden = false;
            if (!dialog.open) dialog.showModal();
            return false;
        } finally {
            this.ending = false;
        }
    }
}
