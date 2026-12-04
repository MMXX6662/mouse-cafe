// Cached platform topology. The floor is split around the two solid crates.
// Cross-platform links carry BOOST_JUMP cost; walk links never cross a gap.
export class NavigationGraph {
    constructor(machines) {
        if (machines.some((m) => m.customerSlot != null)) {
            // Use the right side of the same interaction area, leaving the center for the player.
            this.nodes = new Map(machines.map((m) => [m.id, { id: m.id, x: m.x + 36, y: m.y }]));
            this.edges = new Map(machines.map((m) => [m.id, []]));
            this.searchCount = 0;
            for (const a of machines)
                for (const b of machines)
                    if (a !== b)
                        this.edges
                            .get(a.id)
                            .push({ to: b.id, mode: "WALK", cost: Math.abs(a.x - b.x) });
            return;
        }
        const points = [
            ["FL", 170, 660],
            ["JL", 280, 660],
            ["CL", 380, 550],
            ["TL", 380, 430],
            ["EL", 475, 430],
            ["CUPS", 190, 430],
            ["LEDGE", 590, 310],
            ["SERVICE", 650, 150],
            ["ER", 795, 430],
            ["TR", 900, 430],
            ["COFFEE", 1080, 430],
            ["CR", 900, 550],
            ["JR", 1000, 660],
            ["MILK", 1110, 660],
            ["FC", 580, 660],
            ["FCL", 475, 660],
            ["FCR", 805, 660],
        ];
        this.nodes = new Map(points.map(([id, x, y]) => [id, { id, x, y }]));
        this.edges = new Map(points.map(([id]) => [id, []]));
        this.searchCount = 0;
        const link = (a, b, mode) => {
            const p = this.nodes.get(a),
                q = this.nodes.get(b);
            const cost = Math.hypot(p.x - q.x, p.y - q.y) + (mode === "BOOST_JUMP" ? 110 : 0);
            this.edges.get(a).push({ to: b, mode, cost });
            this.edges.get(b).push({ to: a, mode, cost });
        };
        for (const [a, b] of [
            ["FL", "JL"],
            ["CUPS", "TL"],
            ["TL", "EL"],
            ["ER", "TR"],
            ["TR", "COFFEE"],
            ["JR", "MILK"],
            ["FCL", "FC"],
            ["FC", "FCR"],
        ])
            link(a, b, "WALK");
        for (const [a, b] of [
            ["JL", "CL"],
            ["CL", "TL"],
            ["EL", "LEDGE"],
            ["LEDGE", "SERVICE"],
            ["LEDGE", "ER"],
            ["TR", "CR"],
            ["CR", "JR"],
            ["FCL", "CL"],
            ["FCR", "CR"],
        ])
            link(a, b, "BOOST_JUMP");
        for (const m of machines) {
            const near = this.nearest(m);
            this.nodes.set(m.id, { id: m.id, x: m.x, y: m.y });
            this.edges.set(m.id, []);
            link(m.id, near.id, "WALK");
        }
    }
    nearest(position) {
        const same = [...this.nodes.values()].filter((n) => Math.abs(n.y - position.y) < 3);
        return (same.length ? same : [...this.nodes.values()]).sort(
            (a, b) =>
                Math.hypot(a.x - position.x, a.y - position.y) -
                Math.hypot(b.x - position.x, b.y - position.y),
        )[0];
    }
    route(position, target) {
        this.searchCount++;
        const start = this.nearest(position).id,
            goal = target.id,
            open = new Set([start]),
            costs = new Map([[start, 0]]),
            prev = new Map();
        const end = this.nodes.get(goal);
        if (!end) return null;
        while (open.size) {
            const current = [...open].sort(
                (a, b) =>
                    costs.get(a) +
                    Math.hypot(this.nodes.get(a).x - end.x, this.nodes.get(a).y - end.y) -
                    costs.get(b) -
                    Math.hypot(this.nodes.get(b).x - end.x, this.nodes.get(b).y - end.y),
            )[0];
            if (current === goal) {
                const route = [];
                let key = goal;
                while (key !== start) {
                    const step = prev.get(key);
                    route.unshift({ ...this.nodes.get(key), mode: step.mode });
                    key = step.from;
                }
                const first = this.nodes.get(start);
                if (Math.hypot(first.x - position.x, first.y - position.y) > 2)
                    route.unshift({
                        ...first,
                        mode: Math.abs(first.y - position.y) > 3 ? "BOOST_JUMP" : "WALK",
                    });
                return route;
            }
            open.delete(current);
            for (const edge of this.edges.get(current) || []) {
                const cost = costs.get(current) + edge.cost;
                if (cost < (costs.get(edge.to) ?? Infinity)) {
                    costs.set(edge.to, cost);
                    prev.set(edge.to, { from: current, mode: edge.mode });
                    open.add(edge.to);
                }
            }
        }
        return null;
    }
    estimate(a, b) {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) * 1.5;
    }
}
