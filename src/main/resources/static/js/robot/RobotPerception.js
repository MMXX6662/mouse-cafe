export class RobotPerception {
    snapshot(robot) {
        const g = robot.game;
        return {
            orders: g.orders.active
                .filter((c) => ["AMERICANO", "LATTE"].includes(c.order.drinkType))
                .map((c) => ({
                    customer: c,
                    order: c.order,
                    remaining: g.orders.remaining(c.order),
                    remainingSteps:
                        robot.task?.orderId === c.order.orderId
                            ? robot.task.plan.length - robot.task.step
                            : robot.planner.plan(c.order)?.length,
                    progress: robot.task?.orderId === c.order.orderId ? robot.progress : 0,
                    commitment: robot.task?.orderId === c.order.orderId ? 1 : 0,
                })),
            machines: g.objects.map((m) => ({
                machine: m,
                machineId: m.id,
                type: m.type,
                slots: m.slots.map((s, i) => ({
                    index: i,
                    busy: s.state !== "IDLE",
                    usedByPlayer: s.owner === "PLAYER" && s.state !== "IDLE",
                    reservedByRobot: g.reservations.reservations.get(g.reservations.key(m, i))
                        ?.owner,
                    available: g.reservations.available(m, i, robot.id),
                })),
            })),
            position: { x: robot.x, y: robot.y },
            currentTask: robot.task,
            cupState: robot.cupState,
            currentState: robot.state,
            currentBranch: g.branch,
            navigation: robot.graph.nodes,
        };
    }
}
