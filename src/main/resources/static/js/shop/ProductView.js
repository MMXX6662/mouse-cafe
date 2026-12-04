const names = {
    EQUIPMENT: "设备升级",
    RECIPE: "咖啡配方",
    SPECIAL: "特殊商品",
};
export class ProductView {
    constructor(app) {
        this.app = app;
        this.category = "EQUIPMENT";
        this.requests = new Map();
    }
    async show(category = this.category) {
        const a = this.app;
        this.category = category;
        try {
            a.catalog ??= await a.api.get("/api/shop/catalog");
            a.wallet = await a.api.get("/api/shop/state");
        } catch (e) {
            a.message("商店连接失败", e.message);
            return;
        }
        a.menuScreen();
        const w = a.wallet,
            owned = [...(w.purchasedUpgrades || []), ...(w.ownedRecipes || [])];
        const restricted =
            a.game.branch?.id === "VALLEY_TOWN" && a.game.operations.state?.phase !== "PREPARING";
        const cards = a.catalog.items
            .filter((i) => i.category === category)
            .map((i) => {
                const bought = owned.includes(i.id),
                    missing = i.requiredEquipmentIds.filter(
                        (id) => !w.purchasedUpgrades.includes(id),
                    );
                const requirements = missing.map(
                    (id) => a.catalog.items.find((x) => x.id === id)?.displayName || id,
                );
                const install =
                    bought &&
                    i.category === "EQUIPMENT" &&
                    !(w.installedUpgrades || []).includes(i.id);
                return `<article class="product-card"><div class="product-art">${i.image ? `<img src="${i.image}" alt="${i.displayName}">` : '<span class="recipe-icon" aria-label="咖啡配方">☕</span>'}</div><h3>${i.displayName}</h3><p>${i.description}</p>${i.requiredEquipmentIds.length ? `<small>需要：${i.requiredEquipmentIds.map((id) => a.catalog.items.find((x) => x.id === id).displayName).join("、")}</small>` : ""}<b>${i.price} 金币</b><button class="primary-button" data-buy="${i.id}" data-install="${install}" ${(restricted && i.id !== "LOTTERY_TICKET") || (!install && (bought || missing.length)) ? "disabled" : ""}>${install ? "安装到当前分店" : bought ? (category === "RECIPE" ? "已学习" : "已拥有") : missing.length ? "需要先购买：" + requirements.join("、") : "购买"}</button></article>`;
            })
            .join("");
        a.view.frame(
            `<div class="collection-heading"><h2>流动补给车</h2><p>金币 <b>${w.coins}</b> · 抽奖券 <b>${w.lotteryTickets}</b></p></div><nav class="shop-tabs">${Object.entries(
                names,
            )
                .map(
                    ([id, name]) =>
                        `<button class="${category === id ? "primary" : "secondary"}-button" data-category="${id}" aria-pressed="${category === id}">${name}</button>`,
                )
                .join(
                    "",
                )}</nav><p id="purchase-status" class="form-error" role="status"></p><div class="product-grid">${cards}</div><button id="products-back" class="secondary-button">返回柜台</button><p class="fine-print">商品与余额会保存在当前账户。</p>`,
            { wide: true, back: false },
        );
        if (restricted)
            a.root.querySelector("#purchase-status").textContent =
                "营业及清场期间仅可浏览设备与配方，容量升级请在准备阶段进行。";
        a.root
            .querySelectorAll("[data-category]")
            .forEach((b) => (b.onclick = () => void this.show(b.dataset.category)));
        a.root.querySelector("#products-back").onclick = () => a.shop();
        a.root.querySelectorAll("[data-buy]").forEach((button) => {
            const item = a.catalog.items.find((i) => i.id === button.dataset.buy);
            if (!owned.includes(item.id) && w.coins < item.price && !button.disabled) {
                button.disabled = true;
                button.textContent = "金币不足";
            }
        });
        a.root.querySelectorAll("[data-buy]").forEach(
            (b) =>
                (b.onclick = async () => {
                    if (!a.user) {
                        a.loginPrompt();
                        return;
                    }
                    const id = b.dataset.buy;
                    b.disabled = true;
                    if (b.dataset.install === "true") {
                        try {
                            await a.api.post("/api/operations/install", { itemId: id });
                            await this.show();
                            await a.syncProduction();
                        } catch (e) {
                            a.root.querySelector("#purchase-status").textContent = e.message;
                            b.disabled = false;
                        }
                        return;
                    }
                    if (!this.requests.has(id)) this.requests.set(id, crypto.randomUUID());
                    try {
                        a.wallet = await a.api.post("/api/shop/purchase", {
                            itemId: id,
                            requestId: this.requests.get(id),
                        });
                        this.requests.delete(id);
                        await a.syncProduction();
                        await this.show();
                        a.root.querySelector("#purchase-status").textContent = "购买成功";
                    } catch (e) {
                        a.root.querySelector("#purchase-status").textContent = e.message;
                        b.disabled = false;
                    }
                }),
        );
    }
}
