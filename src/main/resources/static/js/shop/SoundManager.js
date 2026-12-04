import { safeSettings } from "../menu/StorageMigration.js";
export class SoundManager {
    constructor() {
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem("mousecafe-settings") || "{}");
        } catch {}
        this.settings = safeSettings(saved);
        this.lastTick = 0;
    }
    set(key, value) {
        this.settings[key] = value;
        try {
            localStorage.setItem("mousecafe-settings", JSON.stringify(this.settings));
        } catch {}
        if (this.musicGain) this.musicGain.gain.value = this.settings.music;
    }
    tick() {
        if (!this.settings.sound || performance.now() - this.lastTick < 70) return;
        this.lastTick = performance.now();
        try {
            this.context ??= new AudioContext();
            void this.context.resume();
            const oscillator = this.context.createOscillator(),
                gain = this.context.createGain();
            oscillator.type = "triangle";
            oscillator.frequency.value = 950;
            gain.gain.setValueAtTime(this.settings.sound * 0.05, this.context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 0.035);
            oscillator.connect(gain).connect(this.context.destination);
            oscillator.start();
            oscillator.stop(this.context.currentTime + 0.04);
        } catch {}
    }
}
