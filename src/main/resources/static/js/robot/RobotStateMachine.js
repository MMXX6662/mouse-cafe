import { Cup } from "../game/Cup.js";
import { RobotAiConfig as config } from "./RobotAiConfig.js";
export class RobotStateMachine {
    constructor(robot) {
        this.r = robot;
        this.pending = false;
        this.retryAt = 0;
        this.resumeState = null;
        this.generation = 0;
    }
    cancel(reason) {
        const r = this.r;
        const abandoned = r.cup || r.processing?.machine.slots[r.processing.index].cup;
        if (abandoned?.cupId && r.game.operations?.valley)
            void r.game.operations.trash(abandoned).catch(() => {});
        this.generation++;
        if (r.task?.customer.order?.claimedBy === r.id) delete r.task.customer.order.claimedBy;
        for (const m of r.game.objects)
            for (const slot of m.slots)
                if (slot.owner === r.id) {
                    slot.cup = null;
                    slot.state = "IDLE";
                    slot.owner = null;
                }
        r.game.reservations.release(r.id);
        r.cup = null;
        r.task = null;
        r.processing = null;
        r.target = null;
        r.operation = 0;
        r.waitingMaterial = null;
        r.state = r.navigator.moving ? "RECOVER" : "REPLAN";
        r.decisionReason = reason;
        r.reEvaluate();
    }
    valid() {
        const r = this.r;
        return (
            r.task &&
            r.game.orders.active.some(
                (c) =>
                    c.order.orderId === r.task.orderId &&
                    (!c.order.claimedBy || c.order.claimedBy === r.id) &&
                    r.game.orders.remaining(c.order) > 0,
            )
        );
    }
    async request(path, body, success) {
        const generation = this.generation;
        this.pending = true;
        try {
            const data = await this.r.game.api.post(path, body);
            if (generation === this.generation && !this.r.disposed && !this.r.game.ended)
                success(data);
        } catch (error) {
            if (generation === this.generation) {
                this.retryAt = this.r.game.clock + 1000;
                this.r.decisionReason = error.message;
                this.r.state = "REPLAN";
            }
        } finally {
            this.pending = false;
        }
    }
    targetStep() {
        const r = this.r,
            g = r.game,
            step = r.task.plan[r.task.step];
        const type = !r.task.customer.accepted ? "window" : step.machineType;
        const choices = g.objects
            .filter(
                (m) =>
                    m.type === type &&
                    (type !== "window" ||
                        !g.scene?.valley ||
                        m.customerSlot === r.task.customer.slot),
            )
            .flatMap((m) =>
                m.slots.map((s, index) => ({
                    machine: m,
                    index,
                    available:
                        !["coffee", "milk", "water"].includes(type) ||
                        g.reservations.available(m, index, r.id),
                })),
            )
            .filter((c) => c.available)
            .sort((a, b) => r.graph.estimate(r, a.machine) - r.graph.estimate(r, b.machine));
        const choice = choices[0];
        if (!choice) {
            r.state = "WAIT_MACHINE";
            r.target = null;
            return;
        }
        if (["coffee", "milk", "water"].includes(type)) {
            r.state = "RESERVE_MACHINE";
            if (!g.reservations.reserve(choice.machine, choice.index, r.id, config.reservationMs)) {
                r.state = "REPLAN";
                return;
            }
        }
        r.target = choice;
        this.resumeState =
            type === "window"
                ? "MOVE_TO_WINDOW"
                : type === "cups"
                  ? "MOVE_TO_CUP_RACK"
                  : "MOVE_TO_MACHINE";
        r.state = this.resumeState;
        if (!r.navigator.go(choice.machine)) {
            this.cancel("No reachable route");
            this.retryAt = g.clock + 1000;
        }
    }
    update(dt) {
        const r = this.r,
            g = r.game;
        if (r.task && !this.valid()) {
            this.cancel("Order completed by player or expired: release task and cup");
            return;
        }
        if (r.state === "WAIT_STOCK") {
            if ((g.operations?.state?.devices?.[r.waitingMaterial]?.amount ?? 0) <= 0) {
                r.velocity = 0;
                r.boosting = false;
                r.decisionReason = "Waiting for restock: " + r.waitingMaterial;
                return;
            }
            r.waitingMaterial = null;
            r.state = "REPLAN";
            r.reEvaluate();
        }
        if (r.state === "RECOVER") {
            if (r.navigator.update(dt)) r.state = "REPLAN";
            return;
        }
        if (this.pending || g.clock < this.retryAt) return;
        if (g.clock >= r.nextDecision) r.decide();
        if (!r.task) {
            r.state = "IDLE";
            return;
        }
        if (r.processing) {
            r.state = "WAIT_MACHINE";
            r.velocity = 0;
            const { machine, index } = r.processing,
                slot = machine.slots[index];
            if (slot.owner !== r.id) {
                this.cancel("Processing cup unavailable");
                return;
            }
            if (slot.state === "READY") {
                r.cup = machine.take(r.id, index);
                r.processing = null;
                g.reservations.release(r.id);
                r.task.step++;
                r.state = "REPLAN";
                r.reEvaluate();
            }
            return;
        }
        if (!r.target) {
            this.targetStep();
            return;
        }
        const { machine, index } = r.target;
        if (
            ["coffee", "milk", "water"].includes(machine.type) &&
            !g.reservations.available(machine, index, r.id)
        ) {
            g.reservations.release(r.id);
            r.target = null;
            r.state = "REPLAN";
            r.decisionReason = "Player occupied reserved machine: seeking another free head";
            r.reEvaluate();
            return;
        }
        if (r.navigator.moving) {
            if (r.navigator.update(dt)) r.state = this.resumeState;
            return;
        }
        r.velocity = 0;
        r.boosting = false;
        r.operation += dt;
        r.state =
            machine.type === "cups"
                ? "GET_CUP"
                : machine.type === "window"
                  ? "DELIVER"
                  : "USE_MACHINE";
        if (r.operation < config.operationSeconds) return;
        r.operation = 0;
        if (machine.type === "window") {
            if (!r.task.customer.accepted) {
                void this.request(`/api/orders/${r.task.orderId}/accept`, undefined, () => {
                    if (r.task) {
                        r.task.customer.accepted = true;
                        r.target = null;
                        r.state = "REPLAN";
                    }
                });
            } else if (r.cup) {
                void this.request(
                    `/api/orders/${r.task.orderId}/serve`,
                    r.cup.composition(),
                    (data) => {
                        if (data.result === "PERFECT") {
                            g.money = data.money;
                            r.task.customer.receive();
                            g.actions.earned?.();
                            this.cancel("Drink delivered successfully");
                        } else this.cancel(`Delivery ${data.result}: replan`);
                    },
                );
            } else {
                r.target = null;
                this.cancel("Delivery requires a cup");
            }
        } else if (machine.type === "cups") {
            if (g.operations?.valley) {
                void this.request(
                    "/api/operations/cup",
                    { requestId: (r.cupRequestId ??= crypto.randomUUID()), owner: r.id },
                    (data) => {
                        r.cup = new Cup();
                        r.cup.cupId = data.cupId;
                        r.cupRequestId = null;
                        r.task.step++;
                        r.target = null;
                        r.state = "REPLAN";
                    },
                );
                return;
            }
            r.cup = new Cup();
            r.task.step++;
            r.target = null;
            r.state = "REPLAN";
        } else if (machine.start(r.cup, r.id, index)) {
            r.cup = null;
            r.processing = { machine, index };
            r.target = null;
            r.state = "WAIT_MACHINE";
        } else {
            g.reservations.release(r.id);
            r.target = null;
            const material = { coffee: "COFFEE_BEANS", water: "WATER" }[machine.type];
            if (
                g.operations?.valley &&
                material &&
                (g.operations.state?.devices?.[material]?.amount ?? 0) <= 0
            ) {
                r.waitingMaterial = material;
                r.state = "WAIT_STOCK";
                r.decisionReason = "Waiting for restock: " + material;
            } else {
                r.state = "REPLAN";
                r.reEvaluate();
            }
        }
    }
}
