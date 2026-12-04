import { ASSETS } from "./AssetConfig.js";

export function customerPlacement(customer, valley) {
    const cfg = ASSETS.customers[customer.type];
    const window = valley
        ? customer.slot === 0
            ? { x: 830, y: 350, width: 193, height: 136, bottom: 486 }
            : { x: 1065, y: 385, width: 135, height: 112, bottom: 497 }
        : { x: 480, y: 0, width: 442, height: 134, bottom: 134 };
    const moving = ["ARRIVING", "ARRIVAL_STOP", "LEAVING"].includes(customer.state);
    const frame = moving ? cfg.states.WAIT : customer.frame;
    const height = valley ? (customer.slot === 0 ? 106 : 86) : 122;
    const width = (height * cfg.states.WAIT.source[2]) / cfg.states.WAIT.source[3];
    return {
        window,
        frame,
        x: customer.x - width / 2,
        y: window.bottom - height + customer.bobY,
        width,
        height,
    };
}

export function drawCustomers(renderer, game, valley) {
    const ctx = renderer.ctx;
    for (const customer of game.orders.customers) {
        const p = customerPlacement(customer, valley),
            w = p.window;
        ctx.save();
        ctx.beginPath();
        if (valley) {
            ctx.roundRect(w.x, w.y, w.width, w.height, [48, 48, 0, 0]);
        } else {
            ctx.moveTo(480, 0);
            ctx.lineTo(922, 0);
            ctx.lineTo(919, 75);
            ctx.quadraticCurveTo(911, 116, 880, 134);
            ctx.lineTo(530, 134);
            ctx.quadraticCurveTo(482, 115, 480, 64);
            ctx.closePath();
        }
        ctx.clip();
        game.assets.draw(ctx, p.frame, p.x, p.y, p.width, p.height);
        ctx.restore();
    }
}
