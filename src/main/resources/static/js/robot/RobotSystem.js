import { RobotAssistant } from "./RobotAssistant.js";
import { NavigationGraph } from "./NavigationGraph.js";
import { MachineReservationManager } from "./MachineReservationManager.js";
import { RobotAssistantRenderer } from "./RobotAssistantRenderer.js";
export class RobotSystem {
    constructor(game) {
        this.game = game;
        this.robots = [];
        this.renderer = new RobotAssistantRenderer();
        this.debug = false;
        this.loaded = false;
    }
    async configure(owned, branch) {
        this.owned = owned;
        this.branch = branch;
        const eligible = owned && (branch?.aiEmployeeCapacity || 0) > 0;
        if (eligible && !this.loaded) {
            await this.renderer.load();
            this.loaded = true;
        }
        if (!eligible) {
            this.dispose();
            return;
        }
        if (!this.robots.length) this.reset();
        else
            this.robots.forEach((r) => {
                r.graph = new NavigationGraph(this.game.objects);
            });
    }
    bindMachines() {
        this.game.objects.forEach((m, i) => {
            m.id ??= `${m.type}_${i}`;
            m.onPlayerUse = (index) => {
                this.game.reservations.playerPriority(m, index);
                this.robots.forEach((r) => r.reEvaluate());
            };
        });
    }
    reset() {
        this.dispose();
        this.game.reservations = new MachineReservationManager(this.game);
        this.bindMachines();
        if (this.owned && (this.branch?.aiEmployeeCapacity || 0) > 0) {
            const graph = new NavigationGraph(this.game.objects);
            this.robots = [new RobotAssistant(this.game, "ROBOT_01", graph)];
        }
    }
    dispose() {
        this.robots.forEach((r) => r.dispose());
        this.robots = [];
    }
    update(dt) {
        this.robots.forEach((r) => r.update(dt));
    }
    draw(ctx) {
        this.robots.forEach((r) => this.renderer.draw(ctx, r));
    }
    renderDebug() {
        const panel = document.getElementById("robot-debug");
        if (!panel) return;
        panel.hidden = !this.debug;
        if (!this.debug) return;
        panel.textContent = this.robots.length
            ? this.robots
                  .map((r) => {
                      const reservations =
                          [...this.game.reservations.reservations]
                              .filter(([, v]) => v.owner === r.id)
                              .map(([key]) => key)
                              .join(", ") || "NONE";
                      return (
                          `AI ROBOT DEBUG · ${r.id}\nState: ${r.state}\nCurrent Task: ${r.task?.orderId || "NONE"}\nTarget: ${r.target?.machine.id || "NONE"}\nCup: ${r.cupState}\nReserved: ${reservations}\n${r.decisionReason}\nUtility Scores:\n` +
                          r.candidates
                              .map(
                                  (c) =>
                                      `${c.action} #${c.orderId || "-"} ${c.score.toFixed(3)}\n` +
                                      Object.entries(c.factors)
                                          .map(([k, v]) => `${k}=${v.toFixed(2)}`)
                                          .join(" "),
                              )
                              .join("\n")
                      );
                  })
                  .join("\n")
            : "AI ROBOT DEBUG\n未部署：需购买机器人且分店员工容量 ≥ 1。";
    }
}
