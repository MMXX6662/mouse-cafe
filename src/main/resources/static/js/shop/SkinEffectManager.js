export class SkinEffectManager {
    constructor() {
        this.time = 0;
        this.presentationUntil = 0;
        this.intensity = "standard";
    }
    update(dt) {
        this.time += dt;
    }
    presentationMode() {
        this.presentationUntil = this.time + 2.6;
    }
    draw(ctx, x, y, height, enabled) {
        if (!enabled) return;
        const strong = this.time < this.presentationUntil,
            level = { low: 0.45, standard: 1, high: 1.5 }[this.intensity] || 1;
        ctx.save();
        const count = Math.round((strong ? 18 : 6) * level);
        for (let i = 0; i < count; i++) {
            const phase = this.time * (0.4 + (i % 3) * 0.1) + i * 2.4,
                px = x + Math.sin(phase) * (height * 0.35 + (i % 3) * 3),
                py = y - height * 0.5 + Math.cos(phase * 0.7) * height * 0.48;
            ctx.fillStyle =
                "hsla(" +
                ((this.time * 35 + i * 51) % 360) +
                ",70%,78%," +
                (strong ? 0.5 : 0.3) +
                ")";
            ctx.shadowBlur = strong ? 12 : 5;
            ctx.shadowColor = ctx.fillStyle;
            ctx.beginPath();
            ctx.arc(px, py, (strong ? 2 : 1.1) * level, 0, Math.PI * 2);
            ctx.fill();
        }
        const glow = ctx.createRadialGradient(
            x,
            y - height * 0.5,
            2,
            x,
            y - height * 0.5,
            height * 0.7,
        );
        glow.addColorStop(
            0,
            "hsla(" + this.time * 30 + ",70%,80%," + (strong ? 0.15 : 0.06) * level + ")",
        );
        glow.addColorStop(1, "transparent");
        ctx.fillStyle = glow;
        ctx.fillRect(x - height, y - height * 1.3, height * 2, height * 1.6);
        if (this.time % 7 < 0.65 || strong) {
            ctx.strokeStyle = "rgba(255,245,214,.22)";
            ctx.lineWidth = 1.3;
            const sweep = (this.time % 1) * height;
            ctx.beginPath();
            ctx.moveTo(x - height * 0.25, y - sweep);
            ctx.lineTo(x + height * 0.3, y - sweep - 9);
            ctx.stroke();
        }
        ctx.restore();
    }
}
