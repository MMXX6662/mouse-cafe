import { AnimationPlayer } from "./Animation.js";
import { PLAYER_ANIMATIONS } from "./AssetConfig.js";
export class PlayerAnimation {
    constructor(clips = PLAYER_ANIMATIONS) {
        this.player = new AnimationPlayer(clips);
        this.interactionRemaining = 0;
        this.state = "IDLE";
        this.player.play(this.state);
    }
    interact() {
        this.interactionRemaining = 0.3;
        this.state = "INTERACT";
        this.player.play("INTERACT", true);
    }
    update(dt, body) {
        this.interactionRemaining = Math.max(0, this.interactionRemaining - dt);
        // Explicit priority: interaction > airborne > carrying > running > idle.
        this.state =
            this.interactionRemaining > 1e-9
                ? "INTERACT"
                : !body.grounded
                  ? body.velocityY < -100
                      ? "JUMP_START"
                      : body.velocityY > 100
                        ? "FALL"
                        : "JUMP_APEX"
                  : body.heldItem
                    ? body.moving
                        ? "HOLD_RUN"
                        : "HOLD_IDLE"
                    : body.moving
                      ? "RUN"
                      : "IDLE";
        this.player.play(this.state);
        this.player.update(dt);
    }
    get frame() {
        return this.player.currentFrame;
    }
}
