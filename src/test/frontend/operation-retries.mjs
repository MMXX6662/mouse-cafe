import assert from "node:assert/strict";
import { OperationsClient } from "../../main/resources/static/js/game/OperationsClient.js";
import { Machine } from "../../main/resources/static/js/game/Machine.js";
globalThis.document = { createElement: () => ({}), querySelector: () => ({ append() {} }) };
const flush = () => new Promise((resolve) => setImmediate(resolve));
for (const owner of ["PLAYER", "ROBOT_01"]) {
    const machine = new Machine("coffee", "coffee", 0, 0);
    const calls = { cup: [], process: [], collect: [] };
    const actor = { id: "ROBOT_01" };
    const game = {
        branch: { id: "VALLEY_TOWN" },
        scene: { valley: true },
        player: {},
        robotSystem: { robots: [actor] },
        objects: [machine],
        clock: 0,
        notify() {},
        api: {
            post: async (path, body) => {
                const action = path.split("/").at(-1);
                calls[action].push(body.requestId);
                if (calls[action].length === 1) throw new Error("simulated lost response");
                if (action === "cup") return { cupId: "cup-1" };
                if (action === "process") return { readyAt: 3000, operation: {} };
                return {
                    composition: {
                        espressoShots: 1,
                        hotWater: false,
                        milk: false,
                        syrup: "NONE",
                        ice: false,
                        cupId: null,
                    },
                };
            },
        },
    };
    machine.now = () => game.clock;
    const operations = new OperationsClient(game);
    operations.state = { devices: { COFFEE_BEANS: { amount: 8 } } };
    operations.apply = () => {};
    await assert.rejects(() => operations.createCup(owner));
    const cup = await operations.createCup(owner);
    assert.equal(new Set(calls.cup).size, 1);
    operations.attach();
    assert.ok(machine.start(cup, owner));
    await flush();
    assert.equal(machine.state, "IDLE");
    assert.equal(owner === "PLAYER" ? game.player.heldItem : actor.cup, cup);
    assert.ok(machine.start(cup, owner));
    await flush();
    assert.equal(new Set(calls.process).size, 1);
    game.clock = 3100;
    machine.update();
    await flush();
    machine.update();
    await flush();
    assert.equal(new Set(calls.collect).size, 1);
    assert.equal(machine.state, "READY");
    assert.equal(machine.take(owner).cupId, "cup-1");
    operations.state.cups = {
        "restored-cup": {
            owner: "PLAYER",
            machine: "coffee",
            slot: 0,
            working: true,
            readyAt: 3000,
        },
    };
    operations.restoreProduction();
    assert.equal(typeof machine.collectRequestId, "string");
}
console.log(
    "PASS player and robot request reuse after lost cup/process/collect replies; no lost cup or changing token",
);
