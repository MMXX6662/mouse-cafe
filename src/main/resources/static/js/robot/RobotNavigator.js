import { RobotAiConfig as config } from "./RobotAiConfig.js";
export class RobotNavigator {
    constructor(robot) {
        this.robot = robot;
        this.path = [];
        this.edge = null;
    }
    go(target) {
        const route = this.robot.graph.route(this.robot, target);
        if (!route) return false;
        this.path = route;
        this.edge = null;
        return true;
    }
    get moving() {
        return !!this.edge || this.path.length > 0;
    }
    update(dt) {
        const r = this.robot;
        r.velocity = 0;
        r.boosting = false;
        if (!this.edge && this.path.length) {
            const target = this.path.shift();
            this.edge = {
                target,
                phase: target.mode === "BOOST_JUMP" ? "RISE" : "WALK",
                peak: Math.min(r.y, target.y) - 18,
            };
        }
        const edge = this.edge;
        if (!edge) return true;
        const target = edge.target,
            oldX = r.x;
        const approach = (value, to, speed) =>
            value + Math.sign(to - value) * Math.min(Math.abs(to - value), speed * dt);
        if (edge.phase === "WALK") {
            r.x = approach(r.x, target.x, config.moveSpeed);
            if (Math.abs(r.x - target.x) < config.arrivalDistance) this.edge = null;
        } else {
            r.boosting = edge.phase === "RISE";
            r.state = "BOOST_JUMP";
            if (edge.phase === "RISE") {
                r.y = approach(r.y, edge.peak, config.boostSpeed);
                if (r.y === edge.peak) edge.phase = "CROSS";
            } else if (edge.phase === "CROSS") {
                r.x = approach(r.x, target.x, config.moveSpeed);
                if (r.x === target.x) edge.phase = "LAND";
            } else {
                r.y = approach(r.y, target.y, config.boostSpeed * 0.8);
                if (r.y === target.y) this.edge = null;
            }
        }
        r.velocity = (r.x - oldX) / dt;
        if (Math.abs(r.velocity) > 1) r.direction = Math.sign(r.velocity);
        r.wheelRotation += (r.velocity * dt) / 6;
        return !this.moving;
    }
}
