import { recipes, recipeName } from "./RecipeConfig.js";
import { Customer } from "./Customer.js";
export class OrderManager {
    constructor(api, notify) {
        this.api = api;
        this.notify = notify;
        this.customers = [];
        this.sequence = 0;
        this.pending = false;
        this.clockOffset = 0;
        this.lastRetry = 0;
        this.spawnCount = 0;
        this.smallWindowCount = 0;
        this.spawnElapsed = 0;
        this.spawnInterval = 3;
    }
    get active() {
        return this.customers.filter((c) => c.order && c.isWaiting);
    }
    get capacity() {
        return this.sequence >= 2 && !this.customers.some((c) => c.order && c.order.tutorialSecond)
            ? 2
            : 1;
    }
    restore(data) {
        this.spawnInterval = (data.spawnIntervalMs || 3000) / 1000;
        this.sequence = data.sequence;
        this.clockOffset = data.serverTime - Date.now();
        for (const [i, order] of data.orders.entries()) {
            const c = this.createCustomer(i);
            c.x = c.targetX;
            c.state = "WAITING";
            c.order = order;
            c.accepted = (data.acceptedIds || []).includes(order.orderId);
            if (data.sequence === 2) order.tutorialSecond = true;
            this.customers.push(c);
        }
    }
    place(c) {
        if (this.valley) {
            c.targetX = c.slot === 0 ? 930 : 1130;
            c.startX = c.targetX - 70;
            c.x = c.startX;
            c.y = c.slot === 0 ? 354 : 365;
        }
        return c;
    }
    createCustomer(slot) {
        const type = this.valley
            ? slot === 0
                ? "BEAR"
                : ["FOX", "CAT"][this.smallWindowCount++ % 2]
            : ["BEAR", "FOX", "CAT"][this.spawnCount++ % 3];
        return this.place(new Customer(slot, type));
    }
    remaining(order) {
        return order.expiresAt == null
            ? Infinity
            : Math.max(
                  0,
                  (order.expiresAt - (this.now ? this.now() : Date.now() + this.clockOffset)) /
                      1000,
              );
    }
    async generate(c) {
        this.pending = true;
        try {
            c.order = await this.api.post("/api/orders/next");
            this.sequence++;
            if (this.sequence === 2) c.order.tutorialSecond = true;
        } catch (e) {
            this.notify(e.message);
            this.lastRetry = performance.now();
        } finally {
            this.pending = false;
        }
    }
    update(dt, allowSpawn = true) {
        this.spawnElapsed += dt;
        for (const c of this.customers) {
            if (c.order)
                c.patience =
                    this.remaining(c.order) === Infinity
                        ? 1
                        : Math.min(1, this.remaining(c.order) / (c.order.patienceSeconds || 60));
            c.update(dt);
            if (c.isWaiting && c.order && this.remaining(c.order) <= 0) {
                c.leave("等太久啦…");
                this.notify("顾客耐心耗尽，订单取消");
            }
        }
        this.customers = this.customers.filter((c) => c.x < (this.valley ? c.targetX + 225 : 1020));
        if (!allowSpawn) return;
        const targetCapacity =
            this.sequence < 2 || this.customers.some((c) => c.order?.tutorialSecond) ? 1 : 2;
        for (let slot = 0; slot < targetCapacity; slot++)
            if (
                !this.customers.some((c) => c.slot === slot) &&
                this.spawnElapsed >= this.spawnInterval
            ) {
                this.customers.push(this.createCustomer(slot));
                this.spawnElapsed = 0;
            }
        const waiting = this.customers.find((c) => c.isWaiting && !c.order);
        if (waiting && !this.pending && performance.now() - this.lastRetry > 3000)
            void this.generate(waiting);
    }
    render() {
        const active = this.customers.filter(
            (c) => c.order && !c.fulfilled && !["RECEIVE", "HAPPY"].includes(c.state),
        );
        document.getElementById("order-count").textContent =
            active.length + " / " + (this.sequence >= 3 ? 2 : 1);
        document.getElementById("orders").innerHTML = active.length
            ? active
                  .map((c) => {
                      const o = c.order;
                      const remaining = this.remaining(o);
                      return (
                          '<article class="order"><b>' +
                          recipeName(o.drinkType) +
                          "</b><small>窗口 " +
                          (c.slot + 1) +
                          " · " +
                          (c.state === "LEAVING"
                              ? "已超时／正在离开"
                              : c.accepted
                                ? "制作中"
                                : "待接单 · 空手按 E") +
                          "</small><small>" +
                          recipes[o.drinkType][1] +
                          '</small><div class="time">' +
                          (remaining === Infinity
                              ? "∞ 首单 · 无限耐心"
                              : Math.ceil(remaining) + " 秒 · 从订单出现开始计时") +
                          "</div>" +
                          (remaining === Infinity
                              ? ""
                              : '<progress max="' +
                                (o.patienceSeconds || 60) +
                                '" value="' +
                                remaining +
                                '"></progress>') +
                          "</article>"
                      );
                  })
                  .join("")
            : '<p style="font-size:13px;color:#7a8172;line-height:2">顾客正在走向窗口…</p>';
    }
}
