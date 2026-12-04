import { Cup } from "./Cup.js";
import { MATERIAL_NAMES } from "./ValleyScene.js";

export class OperationsClient {
    constructor(game) {
        this.game = game;
        this.state = null;
        this.busy = false;
        this.hud = document.createElement("div");
        this.hud.id = "operation-hud";
        document.querySelector(".stage").append(this.hud);
    }
    get valley() {
        return this.game.branch?.id === "VALLEY_TOWN";
    }
    apply(state) {
        if (!state || state.branchId !== this.game.branch?.id) return;
        if (
            this.state?.branchId === state.branchId &&
            (state.revision ?? 0) < (this.state.revision ?? 0)
        )
            return;
        const previousPhase = this.state?.phase;
        this.state = state;
        if (previousPhase && previousPhase !== state.phase) {
            document.getElementById("toast").textContent = "";
            this.game.toastUntil = 0;
        }
        this.hud.hidden = !this.valley;
        if (!this.valley) {
            this.hud.replaceChildren();
            return;
        }
        this.game.player.rawMaterial = state.carried;
        document.getElementById("total-money").textContent = state.coins;
        this.game.money = state.money;
        this.hud.replaceChildren();
        const status = document.createElement("strong");
        const phaseName = {
            PREPARING: "自由准备",
            OPEN: "营业中",
            CLOSING: "打烊清场",
            SETTLEMENT: "每日结算",
        }[state.phase];
        const detail =
            state.phase === "CLOSING"
                ? "只服务已接订单"
                : state.phase === "OPEN"
                  ? state.remainingSeconds + " 秒"
                  : "";
        status.textContent = `第 ${state.day} 天 · ${phaseName}${detail ? " · " + detail : ""}`;
        this.hud.append(status);
        if (state.carried) {
            const carried = document.createElement("span");
            carried.textContent = `携带：${MATERIAL_NAMES[state.carried.material]} ×${state.carried.amount} · Q 放下`;
            this.hud.append(carried);
        }
        if (state.phase === "CLOSING")
            for (const c of this.game.orders.active) if (!c.accepted) c.leave("已打烊");
        if (state.phase === "SETTLEMENT" && !this.game.ended && !this.game.ending)
            void this.game.endDay();
    }
    async createCup(owner = "PLAYER") {
        const cup = new Cup();
        if (this.valley) {
            this.cupRequests ??= new Map();
            const requestId = this.cupRequests.get(owner) || crypto.randomUUID();
            this.cupRequests.set(owner, requestId);
            const data = await this.game.api.post("/api/operations/cup", { requestId, owner });
            cup.cupId = data.cupId;
            this.cupRequests.delete(owner);
        }
        return cup;
    }
    restoreProduction() {
        if (!this.valley) return;
        // Resume the player's real cup; discard orphan robot work before it chooses a new task.
        for (const [id, saved] of Object.entries(this.state?.cups || {})) {
            const cup = Object.assign(new Cup(), saved, { cupId: id });
            if (saved.owner === "ROBOT_01") {
                void this.trash(cup).catch(() => {});
                continue;
            }
            if (saved.working) {
                const machine = this.game.objects.find((m) => m.type === saved.machine),
                    slot = machine?.slots[saved.slot];
                if (slot)
                    Object.assign(slot, {
                        cup,
                        state: "WORKING",
                        owner: "PLAYER",
                        readyAt: saved.readyAt,
                        remoteCollected: false,
                        collectRequestId: crypto.randomUUID(),
                    });
            } else this.game.player.heldItem = cup;
        }
    }
    async trash(cup) {
        if (cup?.cupId)
            await this.game.api.post("/api/operations/trash", {
                requestId: crypto.randomUUID(),
                cupId: cup.cupId,
            });
    }
    attach() {
        if (!this.valley) return;
        for (const machine of this.game.objects) {
            const originalStart = machine.start.bind(machine),
                originalUpdate = machine.update.bind(machine);
            machine.start = (cup, owner = "PLAYER", index = null) => {
                const selected = index ?? machine.slots.findIndex((s) => s.state === "IDLE");
                const material = { coffee: "COFFEE_BEANS", water: "WATER" }[machine.type];
                if (material && (this.state?.devices?.[material]?.amount ?? 0) <= 0) {
                    this.game.notify("设备缺料，请先补货");
                    return false;
                }
                if (!originalStart(cup, owner, selected)) return false;
                const slot = machine.slots[selected];
                slot.remoteCollected = false;
                slot.collectRequestId = crypto.randomUUID();
                const pending = cup.pendingProcess;
                if (!pending || pending.machine !== machine.type || pending.index !== selected)
                    cup.pendingProcess = {
                        machine: machine.type,
                        index: selected,
                        requestId: crypto.randomUUID(),
                    };
                slot.readyAt = Infinity;
                void this.game.api
                    .post("/api/operations/process", {
                        requestId: cup.pendingProcess.requestId,
                        cupId: cup.cupId,
                        machine: machine.type,
                        slot: selected,
                    })
                    .then((data) => {
                        slot.readyAt = data.readyAt;
                        delete cup.pendingProcess;
                        this.apply(data.operation);
                    })
                    .catch((error) => {
                        slot.state = "IDLE";
                        slot.cup = null;
                        slot.owner = null;
                        if (owner === "PLAYER") this.game.player.heldItem = cup;
                        else {
                            const robot = this.game.robotSystem?.robots.find((r) => r.id === owner);
                            if (robot) {
                                robot.cup = cup;
                                robot.processing = null;
                                robot.target = null;
                                robot.state = "REPLAN";
                            }
                        }
                        this.game.notify(error.message);
                    });
                return true;
            };
            machine.update = () => {
                originalUpdate();
                for (const slot of machine.slots)
                    if (slot.state === "READY" && !slot.remoteCollected) {
                        slot.state = "WORKING";
                        if (slot.collecting) continue;
                        slot.collecting = true;
                        void this.game.api
                            .post("/api/operations/collect", {
                                requestId: slot.collectRequestId,
                                cupId: slot.cup.cupId,
                            })
                            .then((data) => {
                                Object.assign(slot.cup, data.composition, {
                                    cupId: slot.cup.cupId,
                                });
                                slot.remoteCollected = true;
                                slot.state = "READY";
                            })
                            .catch((error) => this.game.notify(error.message))
                            .finally(() => {
                                slot.collecting = false;
                            });
                    }
            };
        }
    }
    nearestSpecial() {
        const p = this.game.player;
        if (!p.grounded) return null;
        if (this.valley) {
            const ground = this.state?.ground;
            if (ground && Math.hypot(p.x - ground.x, p.y - ground.y) < 42)
                return { special: "PICKUP" };
            if (Math.abs(p.y - 235) < 4) {
                const index = Math.round((p.x - 435) / 145);
                if (index >= 0 && index < 4 && Math.abs(p.x - (435 + index * 145)) < 50)
                    return { special: "WAREHOUSE", material: Object.keys(MATERIAL_NAMES)[index] };
            }
            if (Math.hypot(p.x - 1200, p.y - 560) < 45) return { special: "SIGN" };
        }
        return null;
    }
    async transfer(action, material = null) {
        if (this.busy) return;
        this.busy = true;
        try {
            if (["WITHDRAW", "PICKUP"].includes(action) && this.game.player.heldItem)
                throw new Error("请先腾出双手");
            const key =
                "mousecafe-operation-" +
                this.game.api.csrf +
                "-" +
                this.state.branchId +
                "-" +
                action +
                "-" +
                material;
            let requestId = sessionStorage.getItem(key);
            if (!requestId) {
                requestId = crypto.randomUUID();
                sessionStorage.setItem(key, requestId);
            }
            await this.game.api.post("/api/operations/transfer", {
                requestId,
                action,
                material,
                x: this.game.player.x,
                y: this.game.player.y,
            });
            sessionStorage.removeItem(key);
            const data = await this.game.api.post("/api/operations/state");
            this.apply(data);
            this.pose = action === "REFILL" ? "向设备补货" : "放下物品与拾取";
            this.poseUntil = performance.now() + 350;
            this.game.notify("原料转移已保存");
        } catch (error) {
            this.game.notify(error.message);
        } finally {
            this.busy = false;
        }
    }
    dialog(title, text, actions) {
        this.game.input.clear();
        const d = document.createElement("dialog");
        d.className = "menu-dialog paper-panel operation-dialog";
        const heading = document.createElement("h2");
        heading.textContent = title;
        const content = document.createElement("p");
        content.textContent = text;
        const error = document.createElement("p");
        error.className = "form-error";
        d.append(heading, content, error);
        for (const [label, action, disabled] of actions) {
            const b = document.createElement("button");
            b.textContent = label;
            b.className = "secondary-button";
            b.disabled = !!disabled;
            b.onclick = async () => {
                b.disabled = true;
                try {
                    await action();
                    d.close();
                    d.remove();
                    this.game.canvas.focus();
                } catch (e) {
                    error.textContent = e.message;
                    b.disabled = !!disabled;
                }
            };
            d.append(b);
        }
        const cancel = document.createElement("button");
        cancel.textContent = "返回";
        cancel.onclick = () => {
            d.remove();
            this.game.canvas.focus();
        };
        d.append(cancel);
        d.oncancel = () => d.remove();
        document.body.append(d);
        d.showModal();
    }
    sign() {
        if (!this.valley) return;
        if (this.state?.phase !== "PREPARING") {
            this.game.notify("营业时间结束后自动打烊，不能提前关门");
            return;
        }
        this.dialog("开始营业", "确认后开始倒计时。营业期间不能购买设备、配方或升级容量。", [
            [
                "确认开业",
                async () => {
                    this.apply(await this.game.api.post("/api/operations/open"));
                    this.game.paused = false;
                },
            ],
        ]);
    }
    inspect(machine) {
        const material = {
            coffee: "COFFEE_BEANS",
            water: "WATER",
            caramel: "CARAMEL_SYRUP",
            vanilla: "VANILLA_SYRUP",
        }[machine?.type];
        if (!material || !this.valley) {
            this.game.notify("此设备不需要手动补充原料");
            return;
        }
        const s = this.state.devices[material],
            cost = s.level * this.state.upgradeBasePrice;
        this.dialog(
            machine.name,
            `${MATERIAL_NAMES[material]} ${s.amount}/${s.capacity} · 容量等级 ${s.level}/${this.state.maxLevel}\n升级：容量 +${this.state.increments[material]}，${cost} 金币；升级不补满原料。`,
            [
                ["补货", () => this.transfer("REFILL", material), !this.state.carried],
                [
                    "升级容量",
                    () => this.transfer("UPGRADE", material),
                    this.state.phase !== "PREPARING" ||
                        s.level >= this.state.maxLevel ||
                        this.state.coins < cost,
                ],
            ],
        );
    }
    async syrup(machine, cup) {
        if (!cup.pendingAdditive || cup.pendingAdditive.machine !== machine.type)
            cup.pendingAdditive = {
                machine: machine.type,
                processId: crypto.randomUUID(),
                collectId: crypto.randomUUID(),
            };
        const pending = cup.pendingAdditive;
        await this.game.api.post("/api/operations/process", {
            requestId: pending.processId,
            cupId: cup.cupId,
            machine: machine.type,
            slot: 0,
        });
        const data = await this.game.api.post("/api/operations/collect", {
            requestId: pending.collectId,
            cupId: cup.cupId,
        });
        Object.assign(cup, data.composition, { cupId: cup.cupId });
        delete cup.pendingAdditive;
        this.apply(await this.game.api.post("/api/operations/state"));
    }
}
