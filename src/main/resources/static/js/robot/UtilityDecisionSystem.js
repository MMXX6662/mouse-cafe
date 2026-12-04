import { RobotAiConfig as config, clamp01 } from "./RobotAiConfig.js";
export class UtilityDecisionSystem {
    evaluate(context, robot) {
        const candidates = context.orders
            .filter((o) => !o.order.claimedBy || o.order.claimedBy === robot.id)
            .map((o) => {
                const plan = robot.planner.plan(o.order, o.commitment ? robot.cup : null);
                const types = plan.filter((s) => !["cups", "window"].includes(s.machineType));
                const availability = types.length
                    ? types.filter((s) =>
                          context.machines.some(
                              (m) =>
                                  m.type === s.machineType &&
                                  m.slots.some((slot) => slot.available),
                          ),
                      ).length / types.length
                    : 1;
                const first = context.machines.find((m) => m.type === plan[0].machineType)?.machine;
                const factors = {
                    urgency: Number.isFinite(o.remaining)
                        ? 1 / (1 + Math.exp((o.remaining - 30) / 10))
                        : 0.1,
                    progress: clamp01(o.progress),
                    availability,
                    commitment: o.commitment,
                    travel: first ? clamp01(robot.graph.estimate(robot, first) / 2200) : 1,
                };
                const score = clamp01(
                    Object.entries(config.weights).reduce((n, [key, w]) => n + factors[key] * w, 0),
                );
                return {
                    action: o.commitment
                        ? robot.progress >= 0.99
                            ? "DELIVER_DRINK"
                            : "CONTINUE_CURRENT_ORDER"
                        : "MAKE_ORDER",
                    orderId: o.order.orderId,
                    customer: o.customer,
                    factors,
                    score,
                };
            });
        candidates.push({
            action: "IDLE",
            orderId: null,
            factors: {},
            score: config.idleScore,
        });
        candidates.sort((a, b) => b.score - a.score);
        return candidates;
    }
    select(candidates, robot) {
        const current = candidates.find((c) => c.orderId && c.orderId === robot.task?.orderId);
        if (
            current &&
            (robot.cup ||
                robot.processing ||
                robot.boosting ||
                candidates[0].score < current.score + config.switchMargin)
        )
            return current;
        return candidates[0];
    }
}
