export const RobotAiConfig = Object.freeze({
    decisionMs: 350,
    switchMargin: 0.12,
    moveSpeed: 210,
    boostSpeed: 250,
    arrivalDistance: 2,
    reservationMs: 16000,
    operationSeconds: 0.3,
    idleScore: 0.04,
    maxRobots: 1,
    height: 53,
    weights: {
        urgency: 0.5,
        progress: 0.2,
        availability: 0.2,
        commitment: 0.2,
        travel: -0.1,
    },
});
export const clamp01 = (n) => Math.max(0, Math.min(1, n));
