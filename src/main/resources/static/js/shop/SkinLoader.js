import { SkinConfig, AnimationFiles, CupSkinConfig, skinById } from "./SkinConfig.js";
import { PLAYER_ANIMATIONS, ASSETS } from "../game/AssetConfig.js";
import { MATTE_FRAME, clearEdgeMatte } from "./SpriteTransparency.js";
export class SkinLoader {
    constructor() {
        this.current = null;
        this.images = new Map();
    }
    async load(id) {
        if (this.current?.id === id) return this.current;
        const skin = skinById(id),
            images = new Map(),
            animations = {};
        if (skin.id === "DEFAULT") {
            this.images = images;
            this.current = { ...skin, animations: PLAYER_ANIMATIONS, cups: {} };
            return this.current;
        }
        const available = new Set(await (await fetch("/api/shop/assets")).json());
        const load = async (path) => {
            if (!path || !available.has(path)) return null;
            if (images.has(path)) return images.get(path).asset;
            const image = new Image();
            await new Promise((resolve) => {
                image.onload = resolve;
                image.onerror = resolve;
                image.src = path;
            });
            if (!image.naturalWidth) return null;
            const canvas = document.createElement("canvas");
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const c = canvas.getContext("2d", { willReadFrequently: true });
            c.drawImage(image, 0, 0);
            const imageData = c.getImageData(0, 0, canvas.width, canvas.height);
            const pixels = imageData.data;
            const corrected = path === MATTE_FRAME;
            if (corrected) {
                clearEdgeMatte(pixels, canvas.width, canvas.height);
                c.putImageData(imageData, 0, 0);
            }
            let l = canvas.width,
                t = canvas.height,
                r = 0,
                b = 0;
            for (let y = 0; y < canvas.height; y++)
                for (let x = 0; x < canvas.width; x++)
                    if (pixels[(y * canvas.width + x) * 4 + 3] > 24) {
                        l = Math.min(l, x);
                        r = Math.max(r, x);
                        t = Math.min(t, y);
                        b = Math.max(b, y);
                    }
            const asset = {
                path,
                source: [l, t, r - l + 1, b - t + 1],
                anchorX: 0.5,
                anchorY: 1,
            };
            images.set(path, { image: corrected ? canvas : image, asset });
            if (!corrected) canvas.width = canvas.height = 1;
            return asset;
        };
        // Load frames once, preserving the existing animation timings and physics.
        for (const [state, [prefix, count, duration, start = 1]] of Object.entries(
            AnimationFiles,
        )) {
            const frames = [];
            for (let i = 0; i < count; i++)
                frames.push(await load(skin.animationSet + prefix + (start + i) + ".png"));
            animations[state] = {
                ...PLAYER_ANIMATIONS[state],
                frames: frames.map(
                    (f, i) =>
                        f ||
                        animations.RUN?.frames[0] ||
                        PLAYER_ANIMATIONS[state].frames[i % PLAYER_ANIMATIONS[state].frames.length],
                ),
            };
        }
        const cups = {};
        const config = CupSkinConfig[skin.cupSkinId];
        for (const [type, key] of Object.entries({
            EMPTY: "empty",
            ESPRESSO: "espresso",
            AMERICANO: "americano",
            LATTE: "latte",
        }))
            cups[type] = config ? await load(config[key]) : null;
        this.images = images;
        this.current = { ...skin, animations, cups };
        return this.current;
    }
    draw(ctx, asset, x, y, w, h, fallback) {
        const image = this.images.get(asset.path)?.image;
        if (image) ctx.drawImage(image, ...asset.source, x, y, w, h);
        else fallback.draw(ctx, asset, x, y, w, h);
    }
}
