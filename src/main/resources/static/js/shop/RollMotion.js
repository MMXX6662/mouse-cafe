// Integrated velocity profile: accelerate, cruise, then continuously decelerate to zero.
// The last 10 cards pass over ~2.6s. Position depends only on elapsed time, never frame count.
export const CARD_WIDTH = 156,
    CARD_GAP = 12,
    REWARD_INDEX = 55,
    ROLL_DURATION = 7600;
export const ROLL_POINTS = [
    [0, 0],
    [0.5, 14],
    [2.8, 14],
    [4.6, 6],
    [6.1, 2.6],
    [7.6, 0],
];
const total = ROLL_POINTS.slice(1).reduce(
    (sum, [t, v], i) => sum + ((t - ROLL_POINTS[i][0]) * (v + ROLL_POINTS[i][1])) / 2,
    0,
);
export function rollProgress(ms) {
    const time = Math.max(0, Math.min(7.6, ms / 1000));
    let distance = 0;
    for (let i = 1; i < ROLL_POINTS.length; i++) {
        const [a, v0] = ROLL_POINTS[i - 1],
            [b, v1] = ROLL_POINTS[i];
        const dt = Math.max(0, Math.min(time, b) - a);
        distance += v0 * dt + ((v1 - v0) * dt * dt) / (2 * (b - a));
        if (time <= b) break;
    }
    return Math.min(1, distance / total);
}
export function targetOffset(width, index = REWARD_INDEX) {
    return width / 2 - index * (CARD_WIDTH + CARD_GAP) - CARD_WIDTH / 2;
}
