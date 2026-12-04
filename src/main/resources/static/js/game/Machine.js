// Processing follows the paused game clock, never a separate wall-clock timer.
class ProcessingSlot {
    constructor(type, name, x, y, width = 112, depth = 48, height = 80) {
        Object.assign(this, { type, name, x, y, width, depth, height });
        this.state = "IDLE";
        this.cup = null;
        this.readyAt = 0;
        this.durationMs = { coffee: 3000, milk: 2000, water: 1200 }[type] || 0;
        this.activeDurationMs = this.durationMs;
        this.now = () => performance.now();
    }
    get footY() {
        return this.y;
    }
    get progress() {
        if (this.state === "READY") return 1;
        if (this.state !== "WORKING") return 0;
        return Math.max(0, Math.min(1, 1 - (this.readyAt - this.now()) / this.activeDurationMs));
    }
    update() {
        if (this.state !== "WORKING" || this.now() < this.readyAt) return;
        if (this.type === "coffee") this.cup.espressoShots = 1;
        else if (this.type === "milk") this.cup.milk = true;
        else if (this.type === "water") this.cup.hotWater = true;
        this.state = "READY";
    }
    start(cup) {
        if (this.state !== "IDLE" || !cup || !this.durationMs) return false;
        this.cup = cup;
        this.activeDurationMs = this.durationMs;
        this.readyAt = this.now() + this.activeDurationMs;
        this.state = "WORKING";
        return true;
    }
    take() {
        if (this.state !== "READY") return null;
        const cup = this.cup;
        this.cup = null;
        this.state = "IDLE";
        return cup;
    }
}

export class Machine extends ProcessingSlot {
    get slots() {
        return this.secondSlot ? [this, this.secondSlot] : [this];
    }
    enableSecondSlot() {
        this.secondSlot = new ProcessingSlot(this.type, this.name);
        this.secondSlot.durationMs = this.durationMs;
        this.secondSlot.now = () => this.now();
    }
    update() {
        for (const slot of this.slots) ProcessingSlot.prototype.update.call(slot);
    }
    start(cup, owner = "PLAYER", index = null) {
        const slot = index == null ? this.slots.find((s) => s.state === "IDLE") : this.slots[index];
        if (!slot || slot.state !== "IDLE") return false;
        const started = ProcessingSlot.prototype.start.call(slot, cup);
        if (started) {
            slot.owner = owner;
            if (owner === "PLAYER") this.onPlayerUse?.(this.slots.indexOf(slot));
        }
        return started;
    }
    take(owner = "PLAYER", index = null) {
        const valid = (s) => s?.state === "READY" && (!s.owner || s.owner === owner);
        const slot = index == null ? this.slots.find(valid) : this.slots[index];
        if (!valid(slot)) return null;
        const cup = ProcessingSlot.prototype.take.call(slot);
        slot.owner = null;
        return cup;
    }
}

// Render-time crop only: original PNG files and Chinese names stay unchanged.
export const EQUIPMENT_ART = {
    COFFEE_UPGRADE: {
        file: "升级功能/旧式升级咖啡机",
        source: [48, 31, 1151, 1202],
    },
    DOUBLE_COFFEE: {
        file: "升级功能/双头高级咖啡机",
        source: [20, 163, 1215, 991],
    },
    WATER_UPGRADE: { file: "升级功能/稳压热水机", source: [46, 48, 1171, 1131] },
    MILK_UPGRADE: { file: "升级功能/高速奶泡机", source: [46, 41, 1176, 1138] },
    SYRUP: { file: "升级设备/糖浆机", source: [40, 31, 1194, 1213] },
    ICE: { file: "升级设备/制冰机", source: [88, 57, 1101, 1170] },
};
function station(type, name, x, y, width, height, artId = null) {
    return {
        type,
        name,
        x,
        y,
        width,
        height,
        artId,
        spriteX: x - width / 2,
        spriteY: y - height,
        spriteWidth: width,
        spriteHeight: height,
        collisionX: x - width * 0.3,
        collisionY: y - 40,
        collisionWidth: width * 0.6,
        collisionHeight: 40,
        interactionRange: 38,
    };
}
export const MACHINE_LAYOUT = [
    {
        type: "window",
        name: "服务窗口",
        x: 680,
        y: 150,
        width: 240,
        height: 20,
        spriteX: 560,
        spriteY: 130,
        spriteWidth: 240,
        spriteHeight: 20,
        collisionX: 560,
        collisionY: 130,
        collisionWidth: 240,
        collisionHeight: 20,
        interactionRange: 62,
    },
    station("cups", "杯架", 190, 430, 134, 80),
    station("coffee", "咖啡机", 1080, 430, 175, 148),
    station("water", "热水机", 170, 660, 112, 148),
    station("milk", "牛奶机", 1110, 660, 151, 148),
    station("trash", "垃圾桶", 580, 660, 69, 81),
];
export function createMap(upgrades = []) {
    const layout = MACHINE_LAYOUT.map((entry) => ({ ...entry }));
    const upgrade = (type, id, name, duration) => {
        const config = layout.find((entry) => entry.type === type);
        Object.assign(config, { artId: id, name, durationMs: duration });
        config.spriteWidth =
            (config.spriteHeight * EQUIPMENT_ART[id].source[2]) / EQUIPMENT_ART[id].source[3];
        config.spriteX = config.x - config.spriteWidth / 2;
    };
    if (upgrades.includes("DOUBLE_COFFEE"))
        upgrade("coffee", "DOUBLE_COFFEE", "双头高级咖啡机", 1600);
    else if (upgrades.includes("COFFEE_UPGRADE"))
        upgrade("coffee", "COFFEE_UPGRADE", "旧式升级咖啡机", 2200);
    if (upgrades.includes("WATER_UPGRADE")) upgrade("water", "WATER_UPGRADE", "稳压热水机", 800);
    if (upgrades.includes("MILK_UPGRADE")) upgrade("milk", "MILK_UPGRADE", "高速奶泡机", 1300);
    if (upgrades.includes("SYRUP")) {
        layout.push(station("caramel", "焦糖糖浆", 335, 430, 72, 73, "SYRUP"));
        layout.push(station("vanilla", "香草糖浆", 905, 430, 72, 73, "SYRUP"));
    }
    if (upgrades.includes("ICE")) layout.push(station("ice", "制冰机", 445, 430, 84, 89, "ICE"));
    return layout.map((config) => {
        const machine = Object.assign(
            new Machine(
                config.type,
                config.name,
                config.x,
                config.y,
                config.width,
                30,
                config.height,
            ),
            config,
        );
        if (config.artId === "DOUBLE_COFFEE") machine.enableSecondSlot();
        return machine;
    });
}
