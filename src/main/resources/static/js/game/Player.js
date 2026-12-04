import { PlayerAnimation } from "./PlayerAnimation.js";
export class Player {
    constructor(attributes = {}) {
        this.x = 630;
        this.y = 660;
        this.width = 30;
        this.height = 44;
        this.velocityX = 0;
        this.velocityY = 0;
        this.moveSpeed = attributes.moveSpeed ?? 280;
        this.jumpForce = attributes.jumpForce ?? 740;
        this.gravity = attributes.gravity ?? 1600;
        this.carryCapacity = attributes.carryCapacity ?? 1;
        this.grounded = true;
        this.heldItem = null;
        this.interactionTarget = null;
        this.direction = { x: 1, y: 0 };
        this.animation = new PlayerAnimation();
        this.moving = false;
        this.walkTime = 0;
    }
    update(dt, input, collision) {
        if (input.consumeDescend?.()) collision.startDescent?.(this);
        if (input.consumeJump() && this.grounded) {
            this.stairDescent = null;
            this.velocityY = -this.jumpForce;
            this.grounded = false;
        }
        const direction = collision.descentDirection?.(this) ?? input.horizontal();
        this.velocityX = direction * this.moveSpeed * (this.rawMaterial ? 0.85 : 1);
        this.moving = this.velocityX !== 0;
        if (this.moving) {
            this.direction.x = Math.sign(this.velocityX);
            this.walkTime += dt;
        }
        collision.move(this, dt);
        this.animation.update(dt, this);
    }
}
