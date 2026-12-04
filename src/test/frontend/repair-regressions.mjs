import assert from "node:assert/strict";
import { Customer } from "../../main/resources/static/js/game/Customer.js";
import { OrderManager } from "../../main/resources/static/js/game/OrderManager.js";
import { customerPlacement } from "../../main/resources/static/js/game/CustomerRenderer.js";
import { ValleyCamera } from "../../main/resources/static/js/game/ValleyCamera.js";
import { OperationsClient } from "../../main/resources/static/js/game/OperationsClient.js";
import { RobotAssistantRenderer } from "../../main/resources/static/js/robot/RobotAssistantRenderer.js";

for (const valley of [false, true])
    for (const type of ["BEAR", "FOX", "CAT"])
        for (const slot of [0, 1]) {
            const c = new Customer(slot, type);
            c.x = c.targetX;
            let baseline;
            for (const state of [
                "ARRIVING",
                "ARRIVAL_STOP",
                "WAITING",
                "IMPATIENT",
                "UNHAPPY",
                "RECEIVE",
                "HAPPY",
                "LEAVING",
            ]) {
                c.state = state;
                const p = customerPlacement(c, valley);
                assert.ok(p.y < p.window.bottom && p.height > 0);
                if (!baseline) baseline = p;
                assert.equal(p.width, baseline.width);
                assert.equal(p.height, baseline.height);
                assert.ok(Math.abs(p.y - baseline.y) <= 1.5);
                if (["ARRIVING", "ARRIVAL_STOP", "LEAVING"].includes(state))
                    assert.equal(p.frame, c.config.states.WAIT);
            }
        }
const camera = new ValleyCamera();
for (const x of [55, 435, 940, 1200])
    for (const y of [235, 560]) {
        const pos = camera.position({ x, y });
        assert.ok((x - pos.x) * camera.zoom >= 0 && (x - pos.x) * camera.zoom <= 1280);
        assert.ok((y - pos.y) * camera.zoom >= 0 && (y - pos.y) * camera.zoom <= 720);
    }
const hud = { hidden: false, replaceChildren() {}, append() {} };
globalThis.document = {
    createElement: () => hud,
    querySelector: () => ({ append() {} }),
    getElementById: () => ({ textContent: "" }),
};
const g = { branch: { id: "VALLEY_TOWN" }, player: {}, orders: { active: [] } };
const ops = new OperationsClient(g);
ops.apply({ branchId: "VALLEY_TOWN", revision: 4, phase: "OPEN", remainingSeconds: 200 });
ops.apply({ branchId: "VALLEY_TOWN", revision: 3, phase: "PREPARING" });
assert.equal(ops.state.phase, "OPEN");
ops.apply({ branchId: "OLD_STREET", revision: 100, phase: "CONTINUOUS" });
assert.equal(ops.state.branchId, "VALLEY_TOWN");
g.branch = { id: "OLD_STREET" };
ops.apply({ branchId: "OLD_STREET", revision: 100, phase: "CONTINUOUS" });
assert.equal(hud.hidden, true);
assert.equal(ops.nearestSpecial(), null);
const robotRenderer = new RobotAssistantRenderer(),
    parts = [];
robotRenderer.part = (_ctx, name) => parts.push(name);
const ctx = new Proxy({}, { get: () => () => {} });
robotRenderer.draw(ctx, {
    game: { clock: 0 },
    velocity: 0,
    x: 0,
    y: 0,
    direction: 1,
    state: "IDLE",
    cupState: "NONE",
});
assert.equal(parts.filter((x) => x === "机器人主体").length, 1);
for (const part of ["前轮", "后轮", "右机械臂", "左机械臂", "托盘", "推进装置"])
    assert.equal(parts.filter((x) => x === part).length, 1, part);
assert.ok(!parts.includes("推进装置点火"));
parts.length = 0;
robotRenderer.draw(ctx, {
    game: { clock: 100 },
    velocity: 1,
    x: 0,
    y: 0,
    direction: -1,
    state: "DELIVER",
    cupState: "COFFEE",
    boosting: true,
});
assert.ok(
    parts.includes("推进装置点火") && parts.includes("咖啡杯") && !parts.includes("推进装置"),
);
console.log(
    "PASS customer anchors, camera bounds, stale/cross-branch responses, old-street HUD, robot multipart assembly and boost/cup selection",
);

const { valleyEquipment } = await import("../../main/resources/static/js/game/ValleyScene.js");
const { NavigationGraph } = await import("../../main/resources/static/js/robot/NavigationGraph.js");
const stations = valleyEquipment([]);
stations.forEach((m, i) => (m.id ??= m.type + "_" + i));
const graph = new NavigationGraph(stations);
for (const m of stations) {
    assert.equal(graph.nodes.get(m.id).x - m.x, 36);
    assert.ok(36 <= m.interactionRange + m.collisionWidth / 2);
}
console.log(
    "PASS valley robot standing points remain inside real interaction ranges and leave the player center clear",
);

const served = new Customer(1, "CAT");
served.order = { drinkType: "AMERICANO", expiresAt: null };
served.receive();
served.update(0.8);
served.update(1.2);
assert.equal(served.state, "LEAVING");
const orderNodes = { "order-count": {}, orders: {} };
globalThis.document.getElementById = (id) => orderNodes[id];
const manager = new OrderManager({}, () => {});
manager.customers = [served];
manager.render();
assert.equal(orderNodes["order-count"].textContent, "0 / 1");
assert.ok(!orderNodes.orders.innerHTML.includes("已超时"));
const expired = new Customer(0, "FOX");
expired.order = { drinkType: "AMERICANO", expiresAt: Date.now() - 1 };
expired.leave("等太久啦…");
manager.customers = [expired];
manager.render();
assert.ok(orderNodes.orders.innerHTML.includes("已超时"));
console.log(
    "PASS served customers leaving do not return as expired order cards; genuinely expired orders remain visible",
);

const valleyOrders = new OrderManager({}, () => {});
valleyOrders.valley = true;
const smallTypes = new Set();
for (let i = 0; i < 12; i++) {
    assert.equal(valleyOrders.createCustomer(0).type, "BEAR");
    const small = valleyOrders.createCustomer(1);
    assert.notEqual(small.type, "BEAR");
    smallTypes.add(small.type);
}
assert.deepEqual([...smallTypes].sort(), ["CAT", "FOX"]);
valleyOrders.restore({
    serverTime: Date.now(),
    sequence: 3,
    orders: [{ orderId: "a" }, { orderId: "b" }],
});
assert.equal(valleyOrders.customers[0].type, "BEAR");
assert.notEqual(valleyOrders.customers[1].type, "BEAR");
console.log(
    "PASS valley new and restored customers use bear in large window and fox/cat in small window",
);
