import { SkinConfig, skinById } from "./SkinConfig.js";
import { RarityConfig } from "./RarityConfig.js";
import { ShopAssetConfig } from "./ShopAssetConfig.js";
import {
    CARD_WIDTH,
    CARD_GAP,
    REWARD_INDEX,
    ROLL_DURATION,
    rollProgress,
    targetOffset,
} from "./RollMotion.js";
export function skinCard(skin, extra = "") {
    const rarity = RarityConfig[skin.rarity];
    return (
        '<article class="skin-card ' +
        (skin.rarity === "RAINBOW" ? "rainbow" : "") +
        '" style="--rarity:' +
        rarity.color +
        '" data-skin="' +
        skin.id +
        '"><div class="skin-art"><img src="' +
        skin.previewImage +
        '" alt="' +
        skin.displayName +
        '"></div><h3>' +
        skin.displayName +
        '</h3><span class="rarity-name">' +
        rarity.name +
        "</span>" +
        extra +
        "</article>"
    );
}
export function rewardCard(reward) {
    if (reward.type === "SKIN") return skinCard(skinById(reward.skinId));
    const rarity = RarityConfig[reward.rarity];
    return (
        '<article class="skin-card" style="--rarity:' +
        rarity.color +
        '"><div class="skin-art">' +
        (reward.type === "COIN"
            ? '<span class="coin-art">₵</span>'
            : '<img src="' + reward.previewImage + '" alt="抽奖券">') +
        "</div><h3>" +
        reward.displayName +
        '</h3><span class="rarity-name">' +
        (reward.type === "COIN" ? "金币奖励" : "抽奖券奖励") +
        "</span></article>"
    );
}
export class LotteryView {
    constructor(app) {
        this.app = app;
        this.rolling = false;
        this.pending = null;
        this.skip = false;
    }
    pendingKey() {
        return "mousecafe-pending-roll-" + this.app.user?.id;
    }
    rememberPending(value) {
        this.pending = value;
        try {
            if (value) localStorage.setItem(this.pendingKey(), JSON.stringify(value));
            else localStorage.removeItem(this.pendingKey());
        } catch {}
    }
    async show() {
        try {
            this.app.catalog ??= await this.app.api.get("/api/shop/catalog");
            this.app.wallet = await this.app.api.get("/api/shop/state");
        } catch (e) {
            this.app.message("奖池加载失败", e.message);
            return;
        }
        this.resize?.disconnect();
        this.resize = null;
        try {
            const p = JSON.parse(localStorage.getItem(this.pendingKey()) || "null");
            if (p && [1, 10].includes(p.count) && /^[a-zA-Z0-9-]{8,64}$/.test(p.id))
                this.pending = p;
        } catch {}
        const app = this.app;
        app.menuScreen();
        app.view.frame(
            '<div class="lottery-heading"><div><p class="eyebrow">LUCKY MACHINE</p><h2>幸运摇奖</h2></div><span class="ticket-balance"><img src="' +
                ShopAssetConfig.ticket +
                '" alt="摇奖券"><b id="ticket-count">' +
                app.wallet.lotteryTickets +
                '</b></span></div><div class="roll-machine"><div class="indicator" aria-label="固定中奖指针"><i></i><span></span><b></b></div><div class="roll-viewport"><div class="roll-strip"></div></div></div><p class="lottery-rule">皮肤 / 金币 / 抽奖券 · 单抽 1 张券，十连抽 10 张券 · 开始时入账</p><div class="lottery-controls"><button id="roll-start" class="primary-button">开始摇奖</button><button id="roll-ten" class="primary-button">十连抽</button><button id="roll-reveal" class="secondary-button" hidden>查看本轮结果</button><button id="pool-detail" class="secondary-button">奖池详情</button><button id="lottery-collection" class="secondary-button">我的收藏</button><button id="lottery-back" class="secondary-button">返回商店</button></div><p id="roll-progress" role="status"></p><p id="roll-error" class="form-error" role="alert"></p>',
            { wide: true, back: false },
        );
        this.viewport = app.root.querySelector(".roll-viewport");
        this.strip = app.root.querySelector(".roll-strip");
        this.indicator = app.root.querySelector(".indicator");
        this.strip.innerHTML = Array.from({ length: 9 }, (_, i) =>
            rewardCard(app.catalog.rewards[i % app.catalog.rewards.length]),
        ).join("");
        this.strip.style.transform = "translateX(-90px)";
        app.root.querySelector("#roll-start").onclick = () => void this.start(1);
        app.root.querySelector("#roll-ten").onclick = () => void this.start(10);
        app.root.querySelector("#roll-reveal").onclick = () => {
            this.skip = true;
        };
        app.root.querySelector("#pool-detail").onclick = () =>
            app.message(
                "奖池详情",
                app.catalog.rewards
                    .map(
                        (r) =>
                            r.displayName + "：" + (r.weight / app.catalog.totalWeight) * 100 + "%",
                    )
                    .join("；") +
                    "。重复皮肤按普通/稀有/罕见/史诗/绝佳/炫彩转换 " +
                    Object.values(app.catalog.duplicateCoins)
                        .sort((a, b) => a - b)
                        .join("/") +
                    " 金币。无免费赠券。",
            );
        app.root.querySelector("#lottery-collection").onclick = () => app.collection();
        app.root.querySelector("#lottery-back").onclick = () => app.shop();
    }
    async start(count = 1) {
        const app = this.app;
        if (!app.user) {
            app.message("请先登录", "登录后可以摇奖。");
            return;
        }
        if (this.rolling) return;
        if (this.pending) count = this.pending.count;
        this.rolling = true;
        this.skip = false;
        if (!this.pending) this.rememberPending({ id: crypto.randomUUID(), count });
        const controls = [...app.root.querySelectorAll("button")];
        controls.forEach((b) => (b.disabled = true));
        app.root.querySelector("#roll-error").textContent = "";
        try {
            const response = await app.api.post(
                count === 10 ? "/api/shop/roll-ten" : "/api/shop/roll",
                { requestId: this.pending.id },
            );
            app.wallet = await app.api.get("/api/shop/state");
            app.root.querySelector("#ticket-count").textContent = app.wallet.lotteryTickets;
            const results = count === 10 ? response.results : [response];
            const reveal = app.root.querySelector("#roll-reveal");
            reveal.hidden = count !== 10;
            reveal.disabled = false;
            for (let i = 0; i < results.length && !this.skip; i++) {
                app.root.querySelector("#roll-progress").textContent =
                    count === 10 ? "正在揭晓 " + (i + 1) + " / 10" : "";
                await this.animate(results[i].reward);
            }
            reveal.hidden = true;
            app.root.querySelector("#roll-progress").textContent = "";
            if (count === 10) this.batchResult(results);
            else this.result(results[0].reward, results[0]);
            this.rememberPending(null);
        } catch (e) {
            if ([400, 401, 403, 409].includes(e.status)) this.rememberPending(null);
            const error = app.root.querySelector("#roll-error");
            if (error) error.textContent = e.message + "。可点击重试，不会重复扣券。";
        } finally {
            this.rolling = false;
            controls.forEach((b) => (b.disabled = false));
            app.root.querySelector("#roll-reveal").hidden = true;
        }
    }
    async animate(reward) {
        const app = this.app,
            pool = app.catalog.rewards,
            items = Array.from({ length: 68 }, () => pool[Math.floor(Math.random() * pool.length)]);
        items[REWARD_INDEX] = reward;
        this.strip.innerHTML = items.map((s) => rewardCard(s)).join("");
        this.strip.style.setProperty("--card-width", CARD_WIDTH + "px");
        this.strip.style.gap = CARD_GAP + "px";
        let elapsed = 0,
            last = null,
            previous = -1;
        const distance = (REWARD_INDEX - 4) * (CARD_WIDTH + CARD_GAP);
        await new Promise((resolve) => {
            const frame = (time) => {
                if (last !== null && !document.hidden) elapsed += Math.min(time - last, 200);
                last = time;
                const progress = rollProgress(elapsed),
                    offset = targetOffset(this.viewport.clientWidth, 4) - distance * progress;
                this.strip.style.transform = "translate3d(" + offset + "px,0,0)";
                const center = Math.round((distance * progress) / (CARD_WIDTH + CARD_GAP));
                if (center !== previous) {
                    previous = center;
                    app.sound.tick();
                    this.indicator.classList.remove("tick");
                    void this.indicator.offsetWidth;
                    this.indicator.classList.add("tick");
                }
                if (elapsed < ROLL_DURATION && !this.skip) requestAnimationFrame(frame);
                else {
                    this.strip.style.transform =
                        "translate3d(" + targetOffset(this.viewport.clientWidth) + "px,0,0)";
                    resolve();
                }
            };
            requestAnimationFrame(frame);
        });
        const winner = this.strip.children[REWARD_INDEX];
        winner.classList.add("winner");
        winner.setAttribute("data-winner", "true");
        // Exact center is recomputed after resize as well as at the final frame.
        this.resize?.disconnect();
        this.resize = new ResizeObserver(() => {
            if (!this.rolling)
                this.strip.style.transform =
                    "translate3d(" + targetOffset(this.viewport.clientWidth) + "px,0,0)";
        });
        this.resize.observe(this.viewport);
        if (!this.skip) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    batchResult(results) {
        this.app.view.modal(
            '<h2>十连抽结果</h2><p>全部奖励已保存到当前账户。</p><div class="batch-rewards">' +
                results
                    .map(
                        (r, i) =>
                            '<div class="batch-item"><b>#' +
                            (i + 1) +
                            "</b>" +
                            rewardCard(r.reward) +
                            (r.duplicate
                                ? "<p>重复皮肤，已转换 " + r.convertedCoins + " 金币</p>"
                                : "") +
                            "</div>",
                    )
                    .join("") +
                '</div><form><button type="button" class="primary-button" data-cancel>收下</button><button type="submit" hidden></button></form>',
            async () => {},
        );
    }
    result(reward, result) {
        if (reward.type !== "SKIN") {
            this.app.view.modal(
                '<div class="reward-coin">' +
                    rewardCard(reward) +
                    "</div><h2>获得" +
                    (reward.type === "COIN" ? "金币" : "抽奖券") +
                    " × " +
                    reward.amount +
                    '</h2><p>已加入当前账户余额</p><form><button type="button" class="primary-button" data-cancel>收下</button><button type="submit" hidden></button></form>',
                async () => {},
            );
            return;
        }
        const skin = skinById(reward.skinId),
            duplicate = result.duplicate;
        const app = this.app,
            rarity = RarityConfig[skin.rarity];
        app.view.modal(
            '<div class="reward-presentation ' +
                (skin.rarity === "RAINBOW" ? "rainbow" : "") +
                '" style="--rarity:' +
                rarity.color +
                '"><canvas id="reward-effect" width="460" height="320"></canvas><img src="' +
                skin.previewImage +
                '" alt="' +
                skin.displayName +
                '"></div><h2>获得：' +
                skin.displayName +
                "</h2><p>" +
                rarity.name +
                (duplicate
                    ? " · 重复皮肤，已转换 " + result.convertedCoins + " 金币"
                    : " · 已加入收藏") +
                '</p><form><div class="modal-actions"><button type="submit" class="primary-button">装备</button><button type="button" class="secondary-button" id="collect-reward">收入收藏</button><button type="button" class="secondary-button" data-cancel>关闭</button></div><p class="form-error"></p></form>',
            async () => app.equip(skin.id),
        );
        const d = document.querySelector("dialog[open]");
        d.querySelector("#collect-reward").onclick = () => d.close();
        if (skin.effectType === "RAINBOW_FLOW") {
            app.effects.presentationMode();
            const canvas = d.querySelector("canvas"),
                ctx = canvas.getContext("2d");
            let last = performance.now();
            const frame = (now) => {
                if (!d.open) return;
                app.effects.update((now - last) / 1000);
                last = now;
                ctx.clearRect(0, 0, 460, 320);
                app.effects.draw(ctx, 230, 300, 260, true);
                requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        }
    }
}
