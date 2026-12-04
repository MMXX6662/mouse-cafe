import assert from "node:assert/strict";
import { createMap } from "../../main/resources/static/js/game/Machine.js";
import { RobotAssistant } from "../../main/resources/static/js/robot/RobotAssistant.js";
import { RobotSystem } from "../../main/resources/static/js/robot/RobotSystem.js";
import { NavigationGraph } from "../../main/resources/static/js/robot/NavigationGraph.js";
import { MachineReservationManager } from "../../main/resources/static/js/robot/MachineReservationManager.js";
import { Cup } from "../../main/resources/static/js/game/Cup.js";
function world(types = ["AMERICANO"], upgrade = []) {
    const customers = types.map((drinkType, i) => ({
        order: {
            orderId: "order" + i,
            drinkType,
            requiredComposition: {
                espressoShots: 1,
                milk: drinkType === "LATTE",
                hotWater: drinkType === "AMERICANO",
                syrup: "NONE",
                ice: false,
            },
        },
        accepted: false,
        receive() {
            this.done = true;
        },
    }));
    const g = {
        clock: 0,
        ended: false,
        money: 0,
        objects: createMap(upgrade),
        actions: {},
        branch: { id: "VALLEY_TOWN", aiEmployeeCapacity: 1 },
        orders: {
            get active() {
                return customers.filter((c) => !c.done);
            },
            remaining(o) {
                return o.expiresAt == null ? Infinity : Math.max(0, (o.expiresAt - g.clock) / 1000);
            },
        },
        calls: [],
        api: {
            async post(path, body) {
                g.calls.push({ path, body });
                if (path.endsWith("/serve")) {
                    const c = customers.find((c) => path.includes(c.order.orderId));
                    assert.equal(body.espressoShots, 1);
                    assert.equal(body.milk, c.order.drinkType === "LATTE");
                    assert.equal(body.hotWater, c.order.drinkType === "AMERICANO");
                    return { result: "PERFECT", money: g.money + 16 };
                }
                return {};
            },
        },
    };
    g.objects.forEach((m, i) => {
        m.id = m.type + "_" + i;
        m.now = () => g.clock;
    });
    g.reservations = new MachineReservationManager(g);
    const r = new RobotAssistant(g, "ROBOT_01", new NavigationGraph(g.objects));
    return { g, r, customers };
}
async function advance(w, seconds, until = () => false) {
    for (let i = 0; i < seconds * 60; i++) {
        w.g.clock += 1000 / 60;
        w.g.objects.forEach((m) => m.update());
        w.r.update(1 / 60);
        await Promise.resolve();
        if (until()) return true;
    }
    return until();
}
{
    const w = world(["LATTE", "AMERICANO"]);
    w.customers[0].order.expiresAt = 12000;
    w.customers[1].order.expiresAt = 35000;
    w.r.decide();
    assert.equal(w.r.task.orderId, "order0");
    assert.ok(w.r.candidates[0].score > w.r.candidates[1].score);
    w.r.cup = new Cup();
    w.r.task.step = 2;
    w.customers[1].order.expiresAt = 1000;
    w.r.decide();
    assert.equal(w.r.task.orderId, "order0");
}
for (const drink of ["AMERICANO", "LATTE"]) {
    const w = world([drink], ["DOUBLE_COFFEE"]);
    let boosted = false;
    for (let i = 0; i < 100 * 60 && !w.customers[0].done; i++) {
        await advance(w, 1 / 60);
        boosted ||= w.r.boosting;
    }
    assert.ok(w.customers[0].done, drink + " must autonomously finish");
    assert.ok(boosted);
    assert.equal(w.g.calls.filter((c) => c.path.endsWith("/serve")).length, 1);
    assert.equal(w.r.cup, null);
    assert.ok(w.r.graph.searchCount < 20, "A* only on target changes");
    assert.equal(w.g.reservations.reservations.size, 0);
}
{
    const w = world(["LATTE"], ["DOUBLE_COFFEE"]);
    await advance(w, 80, () => w.r.target?.machine.type === "coffee");
    const m = w.r.target.machine,
        slot = w.r.target.index;
    assert.equal(slot, 0);
    m.start(new Cup(), "PLAYER", slot);
    w.r.reEvaluate();
    await advance(w, 0.1);
    assert.ok(w.r.target?.index === 1 || w.r.processing?.index === 1, "replan to second head");
    assert.equal(m.cup.espressoShots, 0);
    await advance(w, 80, () => w.customers[0].done);
    assert.ok(w.customers[0].done);
    assert.equal(m.take("ROBOT_01", 0), null, "robot cannot take player cup");
    assert.ok(m.take("PLAYER", 0));
}
{
    const w = world(["AMERICANO"]);
    await advance(w, 100, () => w.r.cup?.hotWater && w.r.target?.machine.type === "window");
    w.customers[0].done = true;
    await advance(w, 0.1);
    assert.equal(w.r.task, null);
    assert.equal(w.r.cup, null);
    assert.equal(w.g.calls.filter((c) => c.path.endsWith("/serve")).length, 0);
}
{
    const w = world(["LATTE"]);
    await advance(w, 80, () => !!w.r.processing);
    const before = {
        x: w.r.x,
        y: w.r.y,
        clock: w.g.clock,
        remaining: w.r.processing.machine.readyAt - w.g.clock,
    };
    // Game pause omits updates; elapsed real time cannot advance this simulation.
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(w.r.x, before.x);
    assert.equal(w.g.clock, before.clock);
    const system = new RobotSystem(w.g);
    system.loaded = true;
    await system.configure(false, w.g.branch);
    assert.equal(system.robots.length, 0);
    await system.configure(true, { id: "NO_STAFF", aiEmployeeCapacity: 0 });
    assert.equal(system.robots.length, 0);
    await system.configure(true, { id: "OLD_STREET", aiEmployeeCapacity: 1 });
    assert.equal(system.robots.length, 1);
    await system.configure(true, w.g.branch);
    assert.equal(system.robots.length, 1);
    system.dispose();
}
console.log(
    "PASS Utility urgency/commitment, offline autonomous Americano/latte, boost navigation, resource preemption and alternative head, owner isolation, player completion replan, deployment capacities and bounded A*",
);

{
    const w = world(["AMERICANO"]);
    w.g.operations = {
        valley: true,
        state: { devices: { COFFEE_BEANS: { amount: 0 }, WATER: { amount: 10 } } },
    };
    const m = w.g.objects.find((x) => x.type === "coffee"),
        start = m.start.bind(m);
    let emptyAttempts = 0;
    m.start = (...args) => {
        if (w.g.operations.state.devices.COFFEE_BEANS.amount === 0) {
            emptyAttempts++;
            return false;
        }
        return start(...args);
    };
    await advance(w, 100, () => w.r.state === "WAIT_STOCK");
    assert.equal(w.r.state, "WAIT_STOCK");
    const cup = w.r.cup;
    await advance(w, 10);
    assert.equal(emptyAttempts, 1);
    assert.equal(w.r.cup, cup);
    w.g.operations.state.devices.COFFEE_BEANS.amount = 8;
    await advance(w, 100, () => w.customers[0].done);
    assert.ok(w.customers[0].done);
    assert.equal(w.r.waitingMaterial, null);
    console.log(
        "PASS stock starvation waits without machine/toast retry loop, preserves cup and resumes autonomous delivery after refill",
    );
}
