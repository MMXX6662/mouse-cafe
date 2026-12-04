import assert from "node:assert/strict";
import { ValleyCollision } from "../../main/resources/static/js/game/ValleyScene.js";
import { Player } from "../../main/resources/static/js/game/Player.js";
const collision = new ValleyCollision();
function body(x = 400, y = 560) {
    return {
        x,
        y,
        width: 30,
        height: 44,
        velocityX: 0,
        velocityY: 0,
        gravity: 1600,
        grounded: true,
    };
}
function move(p, direction, seconds) {
    p.velocityX = 280 * direction;
    for (let t = 0; t < seconds; t += 1 / 120) collision.move(p, 1 / 120);
}
const p = body();
move(p, -1, 1.06);
assert.ok(Math.abs(p.y - 235) < 1);
move(p, 1, 1.2);
assert.equal(p.y, 235);
move(p, -1, 2);
assert.equal(p.y, 235);
move(p, 1, 1.4);
assert.equal(p.y, 560);
const jump = body(240, 407);
jump.onRamp = true;
jump.grounded = false;
jump.velocityY = -740;
move(jump, 0, 1.2);
assert.ok(jump.grounded);
assert.ok(jump.y >= 235 && jump.y <= 560);
const character = new Player();
character.x = 500;
character.y = 560;
character.rawMaterial = { material: "WATER", amount: 8 };
character.update(0.1, { horizontal: () => 1, consumeJump: () => false }, collision);
assert.equal(character.velocityX, 238);
console.log(
    "PASS smooth stair ascent, upstairs traversal, left-landing return descent, stair jumping and 15% carrying slowdown",
);

for (const x of [65, 110, 165, 200])
    for (const carried of [false, true]) {
        const down = new Player();
        down.x = x;
        down.y = 235;
        down.grounded = true;
        down.rawMaterial = carried ? { material: "WATER", amount: 3 } : null;
        let pressed = true;
        const input = {
            horizontal: () => 0,
            consumeJump: () => false,
            consumeDescend: () => {
                const v = pressed;
                pressed = false;
                return v;
            },
        };
        let previous = { x: down.x, y: down.y };
        for (let i = 0; i < 480; i++) {
            down.update(1 / 120, input, collision);
            assert.ok(Math.abs(down.x - previous.x) <= 280 / 120 + 0.01, "no horizontal teleport");
            assert.ok(Math.abs(down.y - previous.y) <= 4, "continuous stair height");
            previous = { x: down.x, y: down.y };
        }
        assert.equal(down.y, 560);
        assert.equal(down.floorLevel, 0);
        assert.equal(down.stairDescent, null);
        assert.equal(down.velocityX, 0);
    }
for (const [x, y] of [
    [400, 235],
    [165, 560],
])
    assert.equal(collision.startDescent(body(x, y)), false);
console.log(
    "PASS one S near upper entrance descends without D, including carried goods; no teleport or remote-floor trigger",
);

let decoded = 0;
globalThis.Image = class {
    width = 2;
    height = 2;
    async decode() {
        decoded++;
    }
};
globalThis.document = {
    createElement: () => ({
        getContext: () => ({
            drawImage() {},
            getImageData: () => ({ data: new Uint8Array(16).fill(255) }),
        }),
    }),
};
const { ValleyAssets } = await import("../../main/resources/static/js/game/ValleyAssets.js");
const assets = new ValleyAssets();
await assets.load(false);
assert.equal(decoded, 2);
await assets.load(true);
assert.equal(decoded, 20);
await assets.load(true);
assert.equal(decoded, 20);
console.log(
    "PASS lazy signs-only loading, later valley expansion, and no duplicate image decoding",
);
