export class InputManager {
    constructor(canvas) {
        this.keys = new Set();
        this.interact = false;
        this.jumpRequested = false;
        window.addEventListener("keydown", (e) => {
            if (
                !["KeyA", "KeyD", "KeyS", "Space", "KeyE", "KeyQ", "KeyR"].includes(e.code) ||
                document.querySelector("dialog[open]")
            )
                return;
            if (document.activeElement !== canvas) return;
            e.preventDefault();
            this.keys.add(e.code);
            if (e.code === "KeyE" && !e.repeat) this.interact = true;
            if (e.code === "Space" && !e.repeat) this.jumpRequested = true;
            if (e.code === "KeyQ" && !e.repeat) this.drop = true;
            if (e.code === "KeyR" && !e.repeat) this.inspect = true;
            if (e.code === "KeyS" && !e.repeat) this.descend = true;
        });
        window.addEventListener("keyup", (e) => this.keys.delete(e.code));
        window.addEventListener("blur", () => this.clear());
        document.addEventListener("visibilitychange", () => this.clear());
        canvas.addEventListener("pointerdown", () => canvas.focus());
    }
    horizontal() {
        return Number(this.keys.has("KeyD")) - Number(this.keys.has("KeyA"));
    }
    consumeJump() {
        const value = this.jumpRequested;
        this.jumpRequested = false;
        return value;
    }
    consumeDescend() {
        const value = this.descend;
        this.descend = false;
        return value;
    }
    consumeDrop() {
        const value = this.drop;
        this.drop = false;
        return value;
    }
    consumeInspect() {
        const value = this.inspect;
        this.inspect = false;
        this.descend = false;
        return value;
    }
    consumeInteraction() {
        const value = this.interact;
        this.interact = false;
        return value;
    }
    clear() {
        this.keys.clear();
        this.interact = false;
        this.jumpRequested = false;
        this.drop = false;
        this.inspect = false;
    }
}
