import { recipeName, sameComposition } from "./RecipeConfig.js";
import { Cup } from "./Cup.js";
import { MATERIAL_NAMES } from "./ValleyScene.js";
export class InteractionSystem {
    constructor(game) {
        this.game = game;
        this.busy = false;
    }
    nearest() {
        const special = this.game.operations?.nearestSpecial();
        if (special) return special;
        const p = this.game.player;
        return (
            this.game.objects
                .filter((o) => o.type !== "crate")
                .map((o) => {
                    const dx = Math.max(
                        Math.abs(p.x - (o.collisionX + o.collisionWidth / 2)) -
                            o.collisionWidth / 2,
                        0,
                    );
                    const dy = Math.abs(o.collisionY + o.collisionHeight - p.y);
                    if (!p.grounded || dy > 20) return { o, d: Infinity };
                    return { o, d: Math.hypot(dx, dy) };
                })
                .filter((v) => v.d <= v.o.interactionRange)
                .sort((a, b) => a.d - b.d)[0]?.o || null
        );
    }
    prompt(o) {
        if (this.game.operations?.valley && this.game.collision.canDescend(this.game.player))
            return "[S] 下楼";
        if (o?.special === "WAREHOUSE")
            return `[E] 领取${MATERIAL_NAMES[o.material]} · 仓库 ${this.game.operations.state?.warehouse?.[o.material] ?? 0}`;
        if (o?.special)
            return (
                "[E] " +
                {
                    SIGN: "营业牌",
                    SHOP: "与大鼠商人交谈",
                    WAREHOUSE: "领取原料",
                    PICKUP: "拾取原料包",
                }[o.special]
            );
        if (o && this.game.operations?.state?.carried)
            return ["coffee", "water", "caramel", "vanilla"].includes(o.type)
                ? "[E] 补充原料 · R 查看容量"
                : "携带原料中 · Q 放下";
        if (!o || (o.type === "trash" && !this.game.player.heldItem)) return "";
        if (this.busy) return "正在确认订单…";
        const cup = this.game.player.heldItem;
        if (this.game.operations?.valley && this.game.operations?.state?.phase === "PREPARING") {
            if (
                this.game.scene?.valley &&
                ["coffee", "water", "caramel", "vanilla"].includes(o.type)
            )
                return "[E] 查看容量 / 补货";
            if (o.type === "cups") return "确认开业后可拿杯制作";
        }
        if (o.type === "window") {
            const active = this.game.orders.active.filter(
                (c) =>
                    this.game.orders.remaining(c.order) > 0 &&
                    (!this.game.scene?.valley || c.slot === o.customerSlot),
            );
            if (cup)
                return active.some((c) => c.accepted)
                    ? "[E] 交付饮品"
                    : active.some((c) => !c.accepted)
                      ? "请先空手接单"
                      : "暂无可交付订单";
            return active.some((c) => !c.accepted) ? "[E] 接单" : "暂无可交付订单";
        }
        if (o.type === "cups") return cup ? "手里已有杯子" : "[E] 拿杯子";
        if (["coffee", "water", "milk"].includes(o.type)) {
            const slots = o.slots;
            if (cup && slots.some((slot) => slot.state === "IDLE"))
                return o.secondSlot ? "[E] 放入空闲机头" : "[E] 放入杯子加工";
            if (
                slots.some(
                    (slot) => slot.state === "READY" && (!slot.owner || slot.owner === "PLAYER"),
                )
            )
                return cup ? "先腾出双手，再取饮品" : "[E] 取回饮品";
            const working = slots.find((slot) => slot.state === "WORKING");
            if (working)
                return (
                    "正在加工 · " +
                    Math.max(0, (working.readyAt - working.now()) / 1000).toFixed(1) +
                    " 秒"
                );
            return (
                "[E] " +
                { coffee: "萃取", water: "加热水", milk: "加牛奶" }[o.type] +
                " · " +
                o.durationMs / 1000 +
                " 秒"
            );
        }
        return (
            "[E] " + ({ water: "加热水", milk: "加牛奶", trash: "丢弃手中杯子" }[o.type] || o.name)
        );
    }
    async interact(o) {
        if (!o || this.busy) return;
        const g = this.game,
            p = g.player,
            cup = p.heldItem;
        const op = g.operations;
        if (o.special) {
            if (o.special === "SIGN") op.sign();
            else if (o.special === "SHOP") g.actions.shop?.();
            else if (o.special === "WAREHOUSE") await op.transfer("WITHDRAW", o.material);
            else await op.transfer("PICKUP");
            return;
        }
        if (op?.state?.carried) {
            if (!["coffee", "water", "caramel", "vanilla"].includes(o.type)) {
                g.notify("请先放下原料，再操作杯子或窗口");
                return;
            }
            await op.transfer(
                "REFILL",
                {
                    coffee: "COFFEE_BEANS",
                    water: "WATER",
                    caramel: "CARAMEL_SYRUP",
                    vanilla: "VANILLA_SYRUP",
                }[o.type],
            );
            return;
        }
        if (
            op?.valley &&
            !cup &&
            ["coffee", "water", "caramel", "vanilla"].includes(o.type) &&
            o.slots.every((s) => s.state === "IDLE")
        ) {
            op.inspect(o);
            return;
        }
        if (
            op?.valley &&
            op?.state?.phase === "PREPARING" &&
            !["trash", "window"].includes(o.type)
        ) {
            g.notify("请先确认开业；准备阶段可查看容量和补货");
            return;
        }
        p.animation.interact();
        switch (o.type) {
            case "cups":
                if (!cup) {
                    this.busy = true;
                    try {
                        p.heldItem = await op.createCup();
                    } catch (e) {
                        g.notify(e.message);
                    } finally {
                        this.busy = false;
                    }
                    g.notify("拿到空杯，去右上方咖啡机");
                }
                break;
            case "coffee":
            case "water":
            case "milk":
                if (
                    !cup &&
                    o.slots.some(
                        (slot) =>
                            slot.state === "READY" && (!slot.owner || slot.owner === "PLAYER"),
                    )
                ) {
                    p.heldItem = o.take();
                    g.notify("现在手中：" + p.heldItem.name);
                    break;
                }
                if (!o.slots.some((slot) => slot.state === "IDLE")) {
                    g.notify(
                        o.slots.some((slot) => slot.state === "READY")
                            ? "先腾出双手，再取饮品"
                            : "正在加工，可以先去做别的事",
                    );
                    break;
                }
                if (!cup && o.slots.some((slot) => slot.state === "WORKING")) {
                    g.notify("正在加工，可以先去做别的事");
                    break;
                }
                if (!cup) {
                    g.notify("需要手持杯子");
                    break;
                }
                if (o.type === "coffee" && cup.espressoShots !== 0) {
                    g.notify("杯中已经有浓缩，只支持一份");
                    break;
                }
                if ((o.type === "water" && cup.hotWater) || (o.type === "milk" && cup.milk)) {
                    g.notify("杯中已添加该原料");
                    break;
                }
                if (o.start(cup)) {
                    p.heldItem = null;
                    g.notify("加工开始，完成后按 E 取回饮品");
                }
                break;
            case "caramel":
            case "vanilla":
            case "ice":
                if (op?.valley && cup) {
                    this.busy = true;
                    try {
                        await op.syrup(o, cup);
                    } catch (e) {
                        g.notify(e.message);
                    } finally {
                        this.busy = false;
                    }
                    break;
                }
                if (!cup) g.notify("需要手持杯子");
                else if (o.type === "ice") {
                    cup.ice = true;
                    g.notify("现在手中：" + cup.name);
                } else if (cup.syrup !== "NONE") g.notify("杯中已有糖浆；风味不符请丢弃后重做");
                else {
                    cup.syrup = o.type === "caramel" ? "CARAMEL" : "VANILLA";
                    g.notify("现在手中：" + cup.name);
                }
                break;
            case "trash":
                if (cup) {
                    await op.trash(cup);
                    p.heldItem = null;
                    g.notify("已丢弃杯子，重新来一杯");
                }
                break;
            case "window":
                await this.window(cup, o);
                break;
        }
    }
    async window(cup, station) {
        const g = this.game,
            active = g.orders.active.filter(
                (c) => !g.scene?.valley || c.slot === station.customerSlot,
            );
        if (!cup) {
            const c = active.find((c) => !c.accepted);
            if (c) {
                this.busy = true;
                try {
                    await g.api.post("/api/orders/" + c.order.orderId + "/accept");
                    c.accepted = true;
                    c.order.claimedBy = "PLAYER";
                    g.notify("已接单：" + recipeName(c.order.drinkType));
                } catch (e) {
                    g.notify(e.message);
                } finally {
                    this.busy = false;
                }
            } else g.notify(active.length ? "订单已接好，去制作咖啡吧" : "顾客还在路上");
            return;
        }
        const accepted = active.filter((c) => c.accepted);
        if (!accepted.length) {
            g.notify(
                active.length
                    ? "未接单：请先空手接单；可以把杯子放进咖啡机或丢弃后接单"
                    : g.orders.customers.some((c) => c.order && g.orders.remaining(c.order) <= 0)
                      ? "订单已超时，暂无可交付订单"
                      : "暂无可交付订单",
            );
            return;
        }
        const c =
            accepted.find((c) => {
                const r = c.order.requiredComposition;
                return sameComposition(r, cup);
            }) || accepted[0];
        this.busy = true;
        try {
            const result = await g.api.post(
                "/api/orders/" + c.order.orderId + "/serve",
                cup.composition(),
            );
            g.money = result.money;
            if (result.result === "PERFECT") {
                g.player.heldItem = null;
                c.receive();
                g.actions.earned?.();
                g.notify("完美订单！ +" + result.reward + " 金币");
            } else if (result.result === "EXPIRED") {
                c.leave("下次再来");
                g.notify("顾客已超时，杯子仍在手中");
            } else {
                c.feedback = "这不是我要的咖啡";
                g.notify("顾客拒收：配方不符，杯子已保留，可到垃圾桶重做");
            }
        } catch (e) {
            g.notify(e.message);
        } finally {
            this.busy = false;
        }
    }
}
