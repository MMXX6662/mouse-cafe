import { WorldMap } from "./WorldMap.js";
import { BranchSceneConfig } from "../game/BranchSceneConfig.js";
import { ProductView } from "../shop/ProductView.js";
import { language, setLanguage } from "./I18n.js";
import { MenuView } from "./MenuView.js";
import { Game } from "../game/Game.js";
import { ApiClient } from "../game/ApiClient.js";
import { PlayerAnimation } from "../game/PlayerAnimation.js";
import { SkinLoader } from "../shop/SkinLoader.js";
import { SkinConfig, skinById } from "../shop/SkinConfig.js";
import { SkinEffectManager } from "../shop/SkinEffectManager.js";
import { SoundManager } from "../shop/SoundManager.js";
import { ShopScene } from "../shop/ShopScene.js";
import { LotteryView, skinCard } from "../shop/LotteryView.js";
const escapeHtml = (v) =>
    String(v ?? "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
class MenuApp {
    constructor() {
        this.api = new ApiClient();
        this.root = document.getElementById("menu");
        this.stage = document.querySelector(".stage");
        this.shopStage = document.getElementById("shop-stage");
        this.sound = new SoundManager();
        this.effects = new SkinEffectManager();
        this.effects.intensity = this.sound.settings.effect;
        this.skinLoader = new SkinLoader();
        this.wallet = {
            coins: 0,
            lotteryTickets: 0,
            ownedSkins: [],
            equippedSkinId: "DEFAULT",
        };
        this.view = new MenuView(this.root, {
            login: (c) => this.authenticate("login", c),
            register: (c) => this.authenticate("register", c),
            enter: () => this.worldMap.show(),
            logout: () => this.logout(),
            shop: () => this.shop(),
            settings: () => this.settings(),
        });
        const home = this.view.home.bind(this.view);
        this.view.home = () => {
            if (this.lottery?.rolling) return;
            this.menuScreen();
            home();
        };
        this.game = new Game(this.api, {
            earned: () => void this.refreshWallet(),
            pause: () => this.pause(),
            pauseForEvent: () => this.pauseServer(),
            shop: () => this.shop(),
            next: () => this.nextDay(),
            home: () => this.home(),
            settled: (coins) => {
                this.wallet.coins = coins;
                document.getElementById("total-money").textContent = coins;
            },
        });
        this.game.effects = this.effects;
        this.game.skinLoader = this.skinLoader;
        this.worldMap = new WorldMap(this);
        this.products = new ProductView(this);
        this.shopScene = new ShopScene(this);
        this.lottery = new LotteryView(this);
        document.getElementById("game-shop").onclick = () => this.shop();
        document.getElementById("shop-home").onclick = () => this.home();
        document.getElementById("shop-collection").onclick = () => this.collection();
        document.getElementById("shop-cafe").onclick = () =>
            this.user ? this.worldMap.show() : this.loginPrompt();
        document.getElementById("retry-settle").onclick = () => void this.game.endDay();
        this.root.addEventListener(
            "click",
            (e) => {
                if (this.lottery.rolling && e.target.closest("a")) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            },
            true,
        );
        window.addEventListener("keydown", (e) => {
            if (
                e.code === "Escape" &&
                !e.repeat &&
                this.game.ready &&
                !this.stage.hidden &&
                !this.game.ended
            ) {
                e.preventDefault();
                void this.pause();
            }
        });
        window.addEventListener("blur", () => {
            if (this.game.ready && !this.stage.hidden && !this.game.ended) void this.pause();
        });
        document.addEventListener("visibilitychange", () => {
            if (document.hidden && this.game.ready && !this.game.ended) void this.pause();
        });
        window.addEventListener("pagehide", () => this.api.releaseOnUnload());
        setInterval(() => void this.pulse(), 500);
        void this.boot();
    }
    async boot() {
        try {
            const s = await this.api.get("/api/auth/session");
            this.api.csrf = s.csrf;
            this.user = s.user || null;
            this.storyViewed = s.storyViewed;
            this.view.user = this.user;
            this.wallet = await this.api.get("/api/shop/state");
            this.view.home();
        } catch (e) {
            this.message("连接失败", e.message + "，请刷新重试。");
        }
    }
    menuScreen() {
        this.root.hidden = false;
        this.stage.hidden = true;
        this.shopStage.hidden = true;
        if (this.shopScene) this.shopScene.active = false;
    }
    async pauseServer() {
        if (this.game.ready && !this.game.ended && this.api.runId) {
            this.game.paused = true;
            this.game.input.clear();
            const s = await this.api.post("/api/game/pause", { paused: true });
            this.game.clock = s.serverTime;
        }
    }
    async home() {
        try {
            await this.pauseServer();
            document.getElementById("settlement").close();
            this.view.home();
        } catch (e) {
            this.message("无法返回", e.message);
        }
    }
    message(title, text) {
        this.view.modal(
            "<h2>" +
                escapeHtml(title) +
                '</h2><p class="muted">' +
                escapeHtml(text) +
                '</p><form><button type="button" class="primary-button" data-cancel>返回</button><button type="submit" hidden></button></form>',
            async () => {},
        );
    }
    loginPrompt() {
        this.message("请先登录", "可返回首页登录或创建用户，登录后可摇奖和装备皮肤。");
    }
    async authenticate(kind, c) {
        try {
            const s = await this.api.post("/api/auth/" + kind, c);
            this.api.csrf = s.csrf;
            this.user = s.user;
            this.view.user = s.user;
            this.storyViewed = s.storyViewed;
            this.game.ready = false;
            this.api.runId = "";
            this.wallet = await this.api.get("/api/shop/state");
            this.view.home();
        } catch (e) {
            e.field = e.message.includes("用户名")
                ? "username"
                : e.message.includes("密码")
                  ? "password"
                  : undefined;
            throw e;
        }
    }
    async loadSkin(id) {
        this.skin = await this.skinLoader.load(id);
        this.game.skin = this.skin;
        this.game.player.animation = new PlayerAnimation(this.skin.animations);
        this.shopScene.useSkin();
    }
    async refreshWallet() {
        try {
            this.wallet = await this.api.get("/api/shop/state");
            document.getElementById("total-money").textContent = this.wallet.coins;
        } catch (e) {
            this.game.notify("余额更新失败，请重新进入商店查询");
        }
    }
    async syncProduction() {
        await this.game.configureEquipment(
            this.wallet.installedUpgrades || this.wallet.purchasedUpgrades || [],
        );
        this.game.branch = this.branch;
        await this.game.robotSystem.configure(
            this.wallet.purchasedUpgrades?.includes("AI_ROBOT_ASSISTANT"),
            this.branch,
        );
    }
    async enterBranch(id) {
        if (this.api.runId && this.game.ready && !this.game.ended) {
            this.view.modal(
                '<h2>返回世界地图</h2><p>保存并暂停当前分店，返回地图后可以选择其他分店。</p><form><p class="form-error"></p><button type="submit" class="primary-button">保存并返回地图</button><button type="button" data-cancel>取消</button></form>',
                async () => {
                    if (!(await this.returnToMap())) throw new Error("保存失败，请重试");
                },
            );
            return;
        }
        try {
            if (this.api.runId) {
                if (!(await this.returnToMap())) return;
            }
            const state = await this.api.post("/api/branches/enter", {
                branchId: id,
            });
            this.branch = state.branches.find((b) => b.id === id);
            this.storyViewed = state.introStoryPlayed;
            await this.enter();
        } catch (e) {
            this.message("无法进入游戏", e.message);
        }
    }
    async returnToMap() {
        try {
            await this.pauseServer();
            if (this.api.runId) {
                await this.api.post("/api/game/release");
                this.api.runId = "";
                this.game.ready = false;
                this.game.ended = false;
            }
            await this.worldMap.show();
            return true;
        } catch (e) {
            this.message("无法返回", e.message);
            return false;
        }
    }
    async replayStory() {
        try {
            await this.pauseServer();
            this.menuScreen();
            this.root.hidden = true;
            this.stage.hidden = false;
            await this.game.story();
            await this.worldMap.show();
        } catch (e) {
            this.menuScreen();
            this.message("故事加载失败", e.message);
        }
    }
    async enter() {
        if (this.entering) return;
        if (!this.user) {
            this.loginPrompt();
            return;
        }
        this.entering = true;
        try {
            this.menuScreen();
            this.view.frame(
                '<article class="paper-panel"><h2>正在加载游戏</h2><p>首次加载角色素材需要一点时间。</p></article>',
                { back: false },
            );
            this.game.ready = false;
            this.game.branch = this.branch;
            this.game.operations.state = null;
            this.game.scene =
                BranchSceneConfig[
                    this.branch.id === "VALLEY_TOWN" ? "VALLEY" : this.branch.sceneId
                ];
            this.wallet = await this.api.get("/api/shop/state");
            await this.game.load();
            await this.syncProduction();
            await this.loadSkin(this.wallet.equippedSkinId);
            if (!this.api.runId) {
                const data = await this.api.post("/api/game/open", {});
                this.api.runId = data.runId;
            }
            this.root.hidden = true;
            this.stage.hidden = false;
            if (this.branch.id === "OLD_STREET" && !this.storyViewed) {
                await this.game.story();
                await this.api.post("/api/auth/story-viewed");
                this.storyViewed = true;
            }
            if (!this.game.ready) await this.game.start();
            else if (!this.game.ended) {
                const data = await this.api.post("/api/game/pause", { paused: false });
                this.game.clock = data.serverTime;
                this.game.paused = false;
            }
            document.getElementById("total-money").textContent = this.wallet.coins;
            let label = document.getElementById("branch-label");
            if (!label) {
                label = document.createElement("div");
                label.id = "branch-label";
                this.stage.append(label);
            }
            label.textContent =
                this.branch.displayName + (this.game.scene.development ? " · 开发阶段场景" : "");
            this.game.canvas.focus();
            if (this.game.ended && !document.getElementById("settlement").open)
                document.getElementById("settlement").showModal();
        } catch (e) {
            this.menuScreen();
            this.view.home();
            this.message("无法进入游戏", e.message);
        } finally {
            this.entering = false;
        }
    }
    async shop() {
        if (this.loadingShop) return;
        this.loadingShop = true;
        try {
            await this.pauseServer();
            document.getElementById("settlement").close();
            this.menuScreen();
            this.view.frame('<article class="paper-panel"><h2>正在加载商店</h2></article>', {
                back: false,
            });
            await this.game.load();
            await this.loadSkin(this.wallet.equippedSkinId);
            await this.shopScene.load();
            this.root.hidden = true;
            this.shopStage.hidden = false;
            this.shopScene.active = true;
            this.shopScene.input.clear();
            this.shopScene.canvas.focus();
        } catch (e) {
            this.view.home();
            this.message("无法进入商店", e.message);
        } finally {
            this.loadingShop = false;
        }
    }
    truck() {
        void this.products.show();
    }
    async collection() {
        await this.pauseServer();
        this.wallet = await this.api.get("/api/shop/state");
        this.menuScreen();
        const cards = SkinConfig.map((s) =>
            skinCard(
                s,
                '<p class="owned-state">' +
                    (this.wallet.ownedSkins.includes(s.id) ? "已拥有" : "未拥有") +
                    '</p><button class="secondary-button" data-equip="' +
                    s.id +
                    '" ' +
                    (this.user &&
                    (!this.wallet.ownedSkins.includes(s.id) || this.wallet.equippedSkinId === s.id)
                        ? "disabled"
                        : "") +
                    ">" +
                    (this.user && this.wallet.equippedSkinId === s.id ? "已装备" : "装备") +
                    "</button>",
            ),
        ).join("");
        this.view.frame(
            '<div class="collection-heading"><h2>皮肤收藏</h2><p>已拥有 ' +
                this.wallet.ownedSkins.length +
                ' / 6</p></div><div class="collection-grid">' +
                cards +
                '</div><div class="lottery-controls"><button id="collection-default" class="secondary-button">恢复初始造型</button><button id="collection-lottery" class="primary-button">前往商店摇奖机</button><button id="collection-back" class="secondary-button">返回商店</button></div><p class="fine-print">皮肤、金币和摇奖券会保存在当前账户。</p>',
            { wide: true, back: false },
        );
        this.root.querySelectorAll("[data-equip]").forEach(
            (b) =>
                (b.onclick = async () => {
                    if (!this.user) {
                        this.loginPrompt();
                        return;
                    }
                    b.disabled = true;
                    try {
                        await this.equip(b.dataset.equip);
                        await this.collection();
                    } catch (e) {
                        this.message("装备失败", e.message);
                        b.disabled = false;
                    }
                }),
        );
        const initial = this.root.querySelector("#collection-default");
        initial.disabled = this.wallet.equippedSkinId === "DEFAULT";
        initial.onclick = async () => {
            try {
                await this.equip("DEFAULT");
                await this.collection();
            } catch (e) {
                this.message("装备失败", e.message);
            }
        };
        this.root.querySelector("#collection-lottery").onclick = () => {
            void this.shop();
        };
        this.root.querySelector("#collection-back").onclick = () => this.shop();
    }
    async equip(id) {
        if (!this.user) {
            this.loginPrompt();
            return;
        }
        this.wallet = await this.api.post("/api/shop/equip", { skinId: id });
        await this.loadSkin(id);
    }
    async settings() {
        try {
            await this.pauseServer();
        } catch (e) {
            this.message("连接失败", e.message);
            return;
        }
        this.menuScreen();
        const s = this.sound.settings;
        this.view.frame(
            '<article class="paper-panel settings-panel"><h2>设置</h2><label for="language">语言 / Language</label><select id="language"><option value="zh-CN">简体中文</option><option value="en">English</option></select><label>音效音量 <output id="sound-value">' +
                Math.round(s.sound * 100) +
                '%</output><input type="range" id="sound-volume" min="0" max="100" value="' +
                Math.round(s.sound * 100) +
                '"></label><label>音乐音量 <output id="music-value">' +
                Math.round(s.music * 100) +
                '%</output><input type="range" id="music-volume" min="0" max="100" value="' +
                Math.round(s.music * 100) +
                '"></label><p class="muted">当前暂无背景音乐素材，音乐音量会保留供后续使用。</p><label>特效强度 <select id="effect-level"><option value="low">低</option><option value="standard">标准</option><option value="high">高</option></select></label><button id="fullscreen" class="secondary-button">切换全屏</button><form id="cheat-form" autocomplete="off"><label for="cheat-code">作弊码</label><input id="cheat-code" type="password" autocomplete="off" maxlength="64" placeholder="输入作弊码"><button type="submit" class="secondary-button">兑换</button><p id="cheat-status" role="status" aria-live="polite"></p></form></article>',
        );
        const locale = this.root.querySelector("#language");
        locale.value = language();
        locale.onchange = () => setLanguage(locale.value);
        this.root.querySelector("#effect-level").value = s.effect;
        for (const key of ["sound", "music"])
            this.root.querySelector("#" + key + "-volume").oninput = (e) => {
                this.sound.set(key, Number(e.target.value) / 100);
                this.root.querySelector("#" + key + "-value").textContent = e.target.value + "%";
                if (key === "sound") this.sound.tick();
            };
        this.root.querySelector("#effect-level").onchange = (e) => {
            this.sound.set("effect", e.target.value);
            this.effects.intensity = e.target.value;
        };
        this.root.querySelector("#fullscreen").onclick = async () => {
            try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
            } catch {
                this.message("全屏不可用", "当前浏览器不支持全屏操作。");
            }
        };
        const form = this.root.querySelector("#cheat-form");
        form.onsubmit = async (e) => {
            e.preventDefault();
            const status = form.querySelector("#cheat-status"),
                input = form.querySelector("input"),
                button = form.querySelector("button");
            if (!this.user) {
                status.textContent = "请先登录";
                return;
            }
            button.disabled = true;
            status.textContent = "";
            try {
                this.wallet = await this.api.post("/api/shop/redeem", {
                    code: input.value,
                });
                input.value = "";
                status.textContent = "已解锁全部皮肤、设备和配方。首次兑换赠送 10 张抽奖券。";
                await this.syncProduction();
            } catch (error) {
                status.textContent = error.message;
            } finally {
                button.disabled = false;
            }
        };
    }
    async pulse() {
        if (!this.api.runId || this.pulsing) return;
        this.pulsing = true;
        const runId = this.api.runId;
        try {
            const data = await this.api.post("/api/game/heartbeat");
            if (
                runId !== this.api.runId ||
                !this.game.ready ||
                data.operation?.branchId !== this.game.branch?.id
            )
                return;
            this.game.operations.apply(data.operation);
            if (!this.game.paused) this.game.clock = data.serverTime;
            if (data.paused && this.game.ready && !this.game.ended && !this.game.paused)
                await this.pause();
        } catch (e) {
            this.game.paused = true;
            this.game.input.clear();
        } finally {
            this.pulsing = false;
        }
    }
    async pause() {
        if (!this.game.ready || this.game.ended) return;
        try {
            await this.pauseServer();
        } catch {}
        if (this.stage.hidden || document.querySelector("dialog[open]")) return;
        const d = document.createElement("dialog");
        d.className = "menu-dialog paper-panel";
        d.innerHTML =
            '<h2>已暂停</h2><div class="pause-actions"><button id="resume">继续营业</button><button id="pause-shop">商店</button><button id="pause-settings">设置</button><button id="pause-map">返回世界地图</button><button id="pause-home">返回主菜单</button></div><p class="form-error"></p>';
        document.body.append(d);
        d.oncancel = (e) => e.preventDefault();
        d.showModal();
        d.querySelector("#resume").onclick = async () => {
            try {
                const data = await this.api.post("/api/game/pause", { paused: false });
                this.game.clock = data.serverTime;
                this.game.paused = false;
                d.remove();
                this.game.canvas.focus();
            } catch (e) {
                d.querySelector(".form-error").textContent = e.message;
            }
        };
        d.querySelector("#pause-map").onclick = () => {
            d.remove();
            this.view.modal(
                '<h2>返回世界地图</h2><p>保存并暂停当前分店，返回地图后可以选择其他分店。</p><form><p class="form-error"></p><button type="submit" class="primary-button">保存并返回地图</button><button type="button" data-cancel>取消</button></form>',
                async () => {
                    if (!(await this.returnToMap())) throw new Error("保存失败，请重试");
                },
            );
        };
        d.querySelector("#pause-settings").onclick = () => {
            d.remove();
            void this.settings();
        };
        d.querySelector("#pause-shop").onclick = () => {
            d.remove();
            void this.shop();
        };
        d.querySelector("#pause-home").onclick = () => {
            d.remove();
            this.view.home();
        };
    }
    async nextDay() {
        if (this.advancingDay) return;
        this.advancingDay = true;
        try {
            const state = await this.api.post("/api/operations/confirm", {
                day: this.game.settlementDay || this.game.operations.state.day,
            });
            document.getElementById("settlement").close();
            await this.game.start();
            this.game.settlementDay = null;
            await this.refreshWallet();
        } catch (e) {
            this.game.notify(e.message);
        } finally {
            this.advancingDay = false;
        }
    }
    async logout() {
        try {
            if (this.api.runId) await this.api.post("/api/game/release");
            this.api.runId = "";
            this.game.ready = false;
            await this.api.post("/api/auth/logout");
            await this.boot();
        } catch (e) {
            this.message("退出失败", e.message);
        }
    }
}
new MenuApp();
