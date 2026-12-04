export class ValleyCamera {
    constructor() {
        this.zoom = 1.12;
    }
    position(player) {
        const width = 1280 / this.zoom,
            height = 720 / this.zoom;
        return {
            x: Math.max(0, Math.min(1280 - width, player.x - width / 2)),
            y: Math.max(0, Math.min(720 - height, player.y - height * 0.65)),
        };
    }
    apply(ctx, player) {
        const { x, y } = this.position(player);
        ctx.scale(this.zoom, this.zoom);
        ctx.translate(-x, -y);
    }
}
