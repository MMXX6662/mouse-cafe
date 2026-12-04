const names = [
    "机器人主体",
    "前轮",
    "后轮",
    "左机械臂",
    "右机械臂",
    "托盘",
    "空杯",
    "咖啡杯",
    "奶咖杯",
    "推进装置",
    "推进装置点火",
];
export class RobotAssistantRenderer {
    constructor() {
        this.images = new Map();
    }
    async load() {
        await Promise.all(
            names.map(async (name) => {
                const image = new Image();
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = () => reject(new Error("机器人素材加载失败：" + name));
                    image.src = "/assets/cafe/机器人/" + name + ".png";
                });
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;
                const context = canvas.getContext("2d", { willReadFrequently: true });
                context.drawImage(image, 0, 0);
                const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
                let l = canvas.width,
                    t = canvas.height,
                    r = 0,
                    b = 0;
                for (let y = 0; y < canvas.height; y++)
                    for (let x = 0; x < canvas.width; x++)
                        if (data[(y * canvas.width + x) * 4 + 3] > 24) {
                            l = Math.min(l, x);
                            t = Math.min(t, y);
                            r = Math.max(r, x);
                            b = Math.max(b, y);
                        }
                this.images.set(name, { image, source: [l, t, r - l + 1, b - t + 1] });
                canvas.width = canvas.height = 1;
            }),
        );
    }
    part(ctx, name, x, y, w, h, rotation = 0, pivotX = 0, pivotY = 0) {
        const asset = this.images.get(name);
        if (!asset) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.drawImage(asset.image, ...asset.source, -pivotX * w, -pivotY * h, w, h);
        ctx.restore();
    }
    draw(ctx, robot) {
        const time = robot.game.clock / 1000,
            moving = Math.abs(robot.velocity) > 1;
        const bob = moving ? Math.sin(time * 9) * 1 : Math.sin(time * 2) * 0.25;
        ctx.save();
        ctx.translate(robot.x, robot.y);
        ctx.scale(robot.direction || 1, 1);
        ctx.fillStyle = "#251a1540";
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(0, bob);
        ctx.rotate(moving ? (robot.direction * Math.PI) / 120 : 0);
        const wheelAngle = moving ? (robot.x / 7) % (Math.PI * 2) : 0;
        const usingMachine = ["USE_MACHINE", "COLLECT", "DELIVER"].includes(robot.state);
        const armAngle = usingMachine ? Math.sin(time * 5) * 0.07 : 0;

        this.part(ctx, "后轮", 7, -7, 13, 13, wheelAngle, 0.5, 0.5);
        this.part(
            ctx,
            robot.boosting ? "推进装置点火" : "推进装置",
            -22,
            -34,
            13,
            robot.boosting ? 34 : 27,
        );
        this.part(ctx, "右机械臂", 4, -24, 17, 25, -0.45, 0.2, 0.15);
        this.part(ctx, "机器人主体", -19, -54, 35, 48);
        // Overlay the independent wheel on the body's matching hub, not beside it.
        this.part(ctx, "前轮", -8, -7, 14, 14, wheelAngle, 0.5, 0.5);
        this.part(ctx, "左机械臂", -7, -24, 30, 12, armAngle, 0.17, 0.4);

        ctx.save();
        ctx.translate(-7, -24);
        ctx.rotate(armAngle);
        this.part(ctx, "托盘", 25, 4, 23, 7, 0, 0.5, 0.5);
        const cup = { EMPTY: "空杯", COFFEE: "咖啡杯", MILK_COFFEE: "奶咖杯" }[robot.cupState];
        if (cup) this.part(ctx, cup, 25, 2, 9, 10, 0, 0.5, 1);
        ctx.restore();
        ctx.restore();
    }
}
