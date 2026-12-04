/** A clip contains artwork only; it never changes world coordinates. */
export class Animation {
    constructor({ frames, frameDuration = 0.1, loop = true }) {
        if (!frames.length || frameDuration <= 0) throw new Error("Invalid animation clip");
        this.frames = frames;
        this.frameDuration = frameDuration;
        this.loop = loop;
    }
}
export class AnimationPlayer {
    constructor(clips) {
        this.clips = Object.fromEntries(
            Object.entries(clips).map(([key, clip]) => [key, new Animation(clip)]),
        );
        this.currentAnimation = null;
        this.frameIndex = 0;
        this.elapsedTime = 0;
        this.totalTime = 0;
    }
    play(name, restart = false) {
        if (!this.clips[name]) throw new Error("Unknown animation: " + name);
        if (name !== this.currentAnimation || restart) {
            this.currentAnimation = name;
            this.frameIndex = 0;
            this.elapsedTime = 0;
            this.totalTime = 0;
        }
    }
    update(deltaTime) {
        if (!this.currentAnimation) return;
        const clip = this.clips[this.currentAnimation];
        this.totalTime += Math.max(0, deltaTime);
        const passed = Math.floor((this.totalTime + 1e-9) / clip.frameDuration);
        this.frameIndex = clip.loop
            ? passed % clip.frames.length
            : Math.min(passed, clip.frames.length - 1);
        this.elapsedTime = this.totalTime % clip.frameDuration;
    }
    get currentFrame() {
        return this.clips[this.currentAnimation]?.frames[this.frameIndex];
    }
}
