export class CollisionSystem {
    constructor(platforms) {
        this.platforms = platforms;
    }
    move(p, dt) {
        // Small integration steps keep landings stable even when a frame is slow.
        const steps = Math.max(1, Math.ceil(dt / (1 / 120))),
            h = dt / steps;
        for (let i = 0; i < steps; i++) {
            const oldX = p.x,
                oldY = p.y;
            p.x = Math.max(40 + p.width / 2, Math.min(1240 - p.width / 2, p.x + p.velocityX * h));
            for (const b of this.platforms.filter((b) => b.solid)) {
                if (
                    oldY > b.y + 0.01 &&
                    oldY - p.height < b.y + b.height &&
                    p.x + p.width / 2 > b.x &&
                    p.x - p.width / 2 < b.x + b.width
                ) {
                    if (oldX + p.width / 2 <= b.x + 0.01) p.x = b.x - p.width / 2;
                    else if (oldX - p.width / 2 >= b.x + b.width - 0.01)
                        p.x = b.x + b.width + p.width / 2;
                }
            }
            p.velocityY += p.gravity * h;
            let nextY = p.y + p.velocityY * h;
            p.grounded = false;
            for (const b of this.platforms) {
                if (p.x + p.width / 2 <= b.x || p.x - p.width / 2 >= b.x + b.width) continue;
                // Work shelves are one-way platforms: pass upward, land on their top.
                if (p.velocityY >= 0 && oldY <= b.y + 0.05 && nextY >= b.y) {
                    nextY = Math.min(nextY, b.y);
                    p.velocityY = 0;
                    p.grounded = true;
                } else if (
                    b.solid &&
                    p.velocityY < 0 &&
                    oldY - p.height >= b.y + b.height &&
                    nextY - p.height < b.y + b.height
                ) {
                    nextY = b.y + b.height + p.height;
                    p.velocityY = 0;
                }
            }
            p.y = nextY;
        }
    }
}
