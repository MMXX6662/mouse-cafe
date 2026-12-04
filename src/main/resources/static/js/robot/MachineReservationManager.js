export class MachineReservationManager {
    constructor(game) {
        this.game = game;
        this.reservations = new Map();
    }
    key(machine, index = 0) {
        return `${machine.id}:${index}`;
    }
    available(machine, index, owner) {
        const slot = machine.slots[index],
            key = this.key(machine, index),
            r = this.reservations.get(key);
        if (r && r.until < this.game.clock) this.reservations.delete(key);
        const active = this.reservations.get(key);
        return slot.state === "IDLE" && (!active || active.owner === owner);
    }
    reserve(machine, index, owner, duration) {
        if (!this.available(machine, index, owner)) return false;
        this.reservations.set(this.key(machine, index), {
            owner,
            until: this.game.clock + duration,
        });
        return true;
    }
    release(owner) {
        for (const [key, r] of this.reservations)
            if (r.owner === owner) this.reservations.delete(key);
    }
    playerPriority(machine, index) {
        this.reservations.delete(this.key(machine, index));
    }
}
