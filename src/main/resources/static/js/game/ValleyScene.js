import { createMap } from "./Machine.js";

export const VALLEY_GEOMETRY = Object.freeze({
    floor: 560,
    upper: 235,
    stairLeft: 110,
    stairRight: 355,
});
export const MATERIAL_NAMES = {
    COFFEE_BEANS: "咖啡豆",
    WATER: "水",
    CARAMEL_SYRUP: "焦糖糖浆",
    VANILLA_SYRUP: "香草糖浆",
};
export function valleyPlatforms() {
    return [
        { x: 40, y: 560, width: 1200, height: 60, kind: "floor" },
        { x: 110, y: 235, width: 1130, height: 30, kind: "upper", solid: true },
    ];
}
export function valleyEquipment(upgrades) {
    const positions = {
        cups: 390,
        coffee: 480,
        water: 590,
        milk: 690,
        caramel: 780,
        vanilla: 830,
        ice: 885,
        trash: 1060,
    };
    const objects = createMap(upgrades).filter((m) => m.type !== "window");
    for (const m of objects) {
        m.x = positions[m.type];
        m.y = 560;
        const scale = (["caramel", "vanilla"].includes(m.type) ? 0.55 : 0.67) * 0.85;
        m.spriteWidth *= scale;
        m.spriteHeight *= scale;
        m.spriteX = m.x - m.spriteWidth / 2;
        m.spriteY = (m.type === "trash" ? 560 : 502) - m.spriteHeight;
        m.collisionX = m.x - 15;
        m.collisionY = 520;
        m.collisionWidth = 30;
        m.collisionHeight = 40;
        m.interactionRange = 24;
    }
    for (const [slot, x] of [940, 1135].entries()) {
        const window = createMap([])[0];
        Object.assign(window, {
            x,
            y: 560,
            collisionX: x - 22,
            collisionY: 520,
            collisionWidth: 44,
            collisionHeight: 40,
            interactionRange: 32,
            customerSlot: slot,
            id: "window_" + slot,
        });
        objects.unshift(window);
    }
    return objects;
}
export class ValleyCollision {
    canDescend(p) {
        return p.grounded && !p.onRamp && Math.abs(p.y - 235) < 2 && p.x >= 55 && p.x <= 205;
    }
    startDescent(p) {
        if (!this.canDescend(p)) return false;
        p.stairDescent = p.x > 110 ? "APPROACH" : "DOWN";
        return true;
    }
    descentDirection(p) {
        if (!p.stairDescent) return null;
        if (!p.grounded) {
            p.stairDescent = null;
            return null;
        }
        return p.stairDescent === "APPROACH" ? -1 : 1;
    }
    move(p, dt) {
        const steps = Math.max(1, Math.ceil(dt / (1 / 120))),
            h = dt / steps;
        for (let i = 0; i < steps; i++) {
            const oldX = p.x,
                oldY = p.y,
                grounded = p.grounded;
            p.x = Math.max(55, Math.min(1220, p.x + p.velocityX * h));
            const ramp = (x) => 235 + Math.max(0, Math.min(1, (x - 110) / 245)) * 325;
            if (p.stairDescent === "APPROACH" && p.x <= 110) {
                p.x = 110;
                p.stairDescent = "DOWN";
                p.velocityX = Math.abs(p.velocityX);
            }
            if (p.stairDescent === "DOWN") p.onRamp = true;
            if (grounded && oldY > 500 && p.x <= 355 && oldX >= 355 && p.velocityX < 0)
                p.onRamp = true;
            if (grounded && oldY <= 236 && p.x <= 56 && p.velocityX < 0) {
                p.onRamp = true;
                p.floorLevel = 0;
            }
            if (p.onRamp && grounded && p.velocityY >= 0) {
                p.y = ramp(p.x);
                p.velocityY = 0;
                p.grounded = true;
                if (p.x > 355) {
                    p.onRamp = false;
                    p.floorLevel = 0;
                    if (p.stairDescent) {
                        p.stairDescent = null;
                        p.velocityX = 0;
                    }
                }
                if (p.x <= 110 && p.velocityX < 0 && oldY > 235) {
                    p.onRamp = false;
                    p.floorLevel = 1;
                }
                continue;
            }
            p.velocityY += p.gravity * h;
            let y = oldY + p.velocityY * h;
            p.grounded = false;
            if (p.velocityY >= 0) {
                if (p.x >= 55 && oldY <= 235.1 && y >= 235 && !p.onRamp) {
                    y = 235;
                    p.grounded = true;
                    p.floorLevel = 1;
                }
                const slope = ramp(p.x);
                if (p.x >= 110 && p.x <= 355 && oldY <= slope + 5 && y >= slope && !p.grounded) {
                    y = slope;
                    p.onRamp = true;
                    p.grounded = true;
                }
                if (y >= 560) {
                    y = 560;
                    p.onRamp = false;
                    p.grounded = true;
                }
            } else if (p.x >= 110 && oldY - p.height >= 265 && y - p.height < 265) {
                y = 265 + p.height;
                p.velocityY = 0;
            }
            if (p.grounded) p.velocityY = 0;
            p.y = y;
        }
    }
}
