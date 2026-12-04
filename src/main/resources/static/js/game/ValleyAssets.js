const directory = "/assets/cafe/场景素材/山谷小镇素材/";
const carry = "/assets/cafe/鼠鼠人物照片/抱物运动鼠鼠/";
export class ValleyAssets {
    constructor() {
        this.images = new Map();
    }
    async load(all = true) {
        if (this.fullLoaded || (!all && this.images.has("营业中营业牌"))) return;
        const names = [
            "山谷小镇背景",
            "主操作长台",
            "中型设备台",
            "货架",
            "咖啡豆",
            "焦糖糖浆瓶",
            "香草糖浆瓶",
            "水桶",
            "营业中营业牌",
            "休息中营业牌",
        ];
        const poses = [
            "抱物站立鼠鼠",
            "抱物行走1帧",
            "抱物行走2帧",
            "抱物行走3帧",
            "抱物行走第4帧",
            "抱物起跳第1帧",
            "抱物起跳第2帧",
            "抱物起跳第3帧",
            "放下物品与拾取",
            "向设备补货",
        ];
        await Promise.all(
            [...names.map((n) => [n, directory]), ...poses.map((n) => [n, carry])]
                .filter(([name]) => !this.images.has(name) && (all || name.endsWith("营业牌")))
                .map(async ([name, dir]) => {
                    const image = new Image();
                    image.src = dir + name + ".png";
                    await image.decode();
                    let source = [0, 0, image.width, image.height];
                    if (name !== "山谷小镇背景") {
                        const canvas = document.createElement("canvas");
                        canvas.width = image.width;
                        canvas.height = image.height;
                        const ctx = canvas.getContext("2d", { willReadFrequently: true });
                        ctx.drawImage(image, 0, 0);
                        const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
                        let x0 = image.width,
                            y0 = image.height,
                            x1 = 0,
                            y1 = 0;
                        for (let y = 0; y < image.height; y++)
                            for (let x = 0; x < image.width; x++)
                                if (pixels[(y * image.width + x) * 4 + 3] > 24) {
                                    x0 = Math.min(x0, x);
                                    y0 = Math.min(y0, y);
                                    x1 = Math.max(x1, x);
                                    y1 = Math.max(y1, y);
                                }
                        source = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
                    }
                    this.images.set(name, { image, source });
                }),
        );
        if (all) this.fullLoaded = true;
    }
    draw(ctx, name, x, y, width, height) {
        const art = this.images.get(name);
        if (!art) return;
        ctx.drawImage(art.image, ...art.source, x, y, width, height);
    }
}
