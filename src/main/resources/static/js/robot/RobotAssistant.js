import { RobotAiConfig as config } from "./RobotAiConfig.js";
import { RobotPerception } from "./RobotPerception.js";
import { UtilityDecisionSystem } from "./UtilityDecisionSystem.js";
import { RecipeTaskPlanner } from "./RecipeTaskPlanner.js";
import { RobotNavigator } from "./RobotNavigator.js";
import { RobotStateMachine } from "./RobotStateMachine.js";
export class RobotAssistant {
    constructor(game, id, graph) {
        Object.assign(this, {
            game,
            id,
            graph,
            x: 580,
            y: 660,
            state: "IDLE",
            direction: 1,
            velocity: 0,
            wheelRotation: 0,
            cup: null,
            task: null,
            processing: null,
            target: null,
            boosting: false,
            operation: 0,
            decisionReason: "Waiting for orders",
            candidates: [],
            nextDecision: 0,
            disposed: false,
        });
        this.perception = new RobotPerception();
        if (game.scene?.valley) {
            this.x = 720;
            this.y = 560;
        }
        this.decision = new UtilityDecisionSystem();
        this.planner = new RecipeTaskPlanner();
        this.navigator = new RobotNavigator(this);
        this.fsm = new RobotStateMachine(this);
    }
    get cupState() {
        return !this.cup
            ? "NONE"
            : this.cup.milk
              ? "MILK_COFFEE"
              : this.cup.espressoShots
                ? "COFFEE"
                : "EMPTY";
    }
    get progress() {
        return this.task ? this.task.step / Math.max(1, this.task.plan.length) : 0;
    }
    reEvaluate() {
        this.nextDecision = 0;
    }
    update(dt) {
        if (!this.disposed) this.fsm.update(dt);
    }
    decide() {
        const context = this.perception.snapshot(this);
        this.candidates = this.decision.evaluate(context, this);
        const selected = this.decision.select(this.candidates, this);
        this.nextDecision = this.game.clock + config.decisionMs;
        if (selected.orderId && selected.orderId !== this.task?.orderId) {
            this.fsm.cancel("Switching to a higher utility order");
            const order = selected.customer.order;
            order.claimedBy = this.id;
            this.task = {
                orderId: order.orderId,
                customer: selected.customer,
                plan: this.planner.plan(order),
                step: 0,
            };
            this.decisionReason = `Selected ${order.drinkType} #${order.orderId}: urgency ${selected.factors.urgency.toFixed(2)}, availability ${selected.factors.availability.toFixed(2)}, travel ${selected.factors.travel.toFixed(2)}`;
            this.state = "SELECT_TASK";
        }
    }
    dispose() {
        this.fsm.cancel("Shift ended");
        this.disposed = true;
    }
}
