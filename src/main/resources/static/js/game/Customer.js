import { ASSETS } from "./AssetConfig.js";
import { AnimationPlayer } from "./Animation.js";
export class Customer {
    constructor(slot, type = "BEAR") {
        this.slot = slot;
        this.type = type;
        this.startX = 390;
        this.x = this.startX;
        this.y = 4;
        this.targetX = slot === 0 ? 610 : 790;
        this.state = "ARRIVING";
        this.stateTime = 0;
        this.order = null;
        this.accepted = false;
        this.fulfilled = false;
        this.feedback = "";
        this.patience = 1;
        this.config = ASSETS.customers[type];
        this.walk = new AnimationPlayer({ walk: this.config.arrival });
        this.walk.play("walk");
    }
    get isWaiting() {
        return ["WAITING", "IMPATIENT", "UNHAPPY"].includes(this.state);
    }
    get mood() {
        return this.state === "WAITING" ? "WAIT" : this.state;
    }
    get footY() {
        return this.y;
    }
    get frame() {
        return ["ARRIVING", "LEAVING"].includes(this.state)
            ? this.walk.currentFrame
            : this.state === "ARRIVAL_STOP"
              ? this.config.stop
              : this.config.states[this.mood];
    }
    get bobY() {
        return ["ARRIVING", "LEAVING"].includes(this.state)
            ? Math.sin((this.walk.totalTime * Math.PI) / 0.16) * 1.5
            : 0;
    }
    transition(state) {
        this.state = state;
        this.stateTime = 0;
    }
    static arrivalProgress(t) {
        // C1 continuous: cruise through 80% of distance, then cubic ease-out.
        const split = 4 / 7;
        t = Math.max(0, Math.min(1, t));
        return t < split
            ? (0.8 * t) / split
            : 0.8 + 0.2 * (1 - Math.pow(1 - (t - split) / (1 - split), 3));
    }
    update(dt) {
        this.stateTime += dt;
        if (this.state === "ARRIVING") {
            this.walk.update(dt);
            const duration = this.config.arrivalDuration - this.config.stopDuration;
            this.x =
                this.startX +
                (this.targetX - this.startX) * Customer.arrivalProgress(this.stateTime / duration);
            if (this.stateTime + 1e-9 >= duration) {
                const excess = this.stateTime - duration;
                this.x = this.targetX;
                this.transition("ARRIVAL_STOP");
                this.stateTime = Math.max(0, excess);
            }
        } else if (this.state === "LEAVING") {
            this.walk.update(dt);
            this.x += 260 * dt;
        }
        if (this.state === "ARRIVAL_STOP" && this.stateTime + 1e-9 >= this.config.stopDuration)
            this.transition("WAITING");
        else if (this.state === "RECEIVE" && this.stateTime + 1e-9 >= 0.8) this.transition("HAPPY");
        else if (this.state === "HAPPY" && this.stateTime + 1e-9 >= 1.2) this.leave("谢谢！");
        if (this.isWaiting)
            this.state =
                this.patience >= 0.6 ? "WAITING" : this.patience >= 0.25 ? "IMPATIENT" : "UNHAPPY";
    }
    receive() {
        this.fulfilled = true;
        this.feedback = "谢谢！";
        this.transition("RECEIVE");
    }
    leave(feedback) {
        this.feedback = feedback;
        this.transition("LEAVING");
        this.walk.play("walk", true);
    }
}
