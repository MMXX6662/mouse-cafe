export const GAME_WIDTH = 1280,
    GAME_HEIGHT = 720;
export class CanvasViewport {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.ratio = 0;
    }
    sync() {
        // CSS owns the 16:9 fit. Allocate enough pixels for both DPR and large windows.
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const ratio = dpr * Math.max(1, rect.width / GAME_WIDTH);
        const width = Math.round(GAME_WIDTH * ratio),
            height = Math.round(GAME_HEIGHT * ratio);
        if (this.canvas.width !== width || this.canvas.height !== height) {
            this.canvas.width = width;
            this.canvas.height = height;
        }
        this.ratio = ratio;
        this.ctx.setTransform(width / GAME_WIDTH, 0, 0, height / GAME_HEIGHT, 0, 0);
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = "high";
    }
}
