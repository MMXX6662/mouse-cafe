import { ASSETS } from "./AssetConfig.js";
export class AssetLoader {
    constructor() {
        this.images = new Map();
    }
    async load(onProgress) {
        const unique = new Map();
        const walk = (o) => {
            if (o.path) unique.set(o.path, o);
            else for (const v of Object.values(o)) if (v && typeof v === "object") walk(v);
        };
        walk(ASSETS);
        const entries = [...unique.values()];
        let done = 0;
        await Promise.all(
            entries.map(async (asset) => {
                if (!this.images.has(asset.path)) {
                    const img = new Image();
                    await new Promise((resolve, reject) => {
                        img.onload = resolve;
                        img.onerror = () => reject(new Error("图片加载失败：" + asset.path));
                        img.src = asset.path;
                    });
                    await img.decode();
                    this.images.set(asset.path, img);
                }
                onProgress(++done, entries.length);
            }),
        );
    }
    draw(ctx, asset, x, y, w, h) {
        const image = this.images.get(asset.path);
        if (image) ctx.drawImage(image, ...asset.source, x, y, w, h);
    }
}
