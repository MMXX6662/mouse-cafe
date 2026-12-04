# MouseCafe v0.8 开发前参考研究

研究日期：2026-10-04。下面是架构分析，未复制参考源码。

## Utility_AI_GDExtension

阅读 [README](https://github.com/JarkkoPar/Utility_AI_GDExtension)、[节点文档](https://github.com/JarkkoPar/Utility_AI_GDExtension/blob/main/documentation/Nodes_latest.md)。传感器给 consideration 提供上下文；behaviour 用 consideration 评分，action 执行步骤。文档将 evaluate_options 与 update_current_behaviour 分开，并提供 thinking_delay 和 current_behaviour_bias 抑制反复切换。MouseCafe采用共享感知快照、归一化因素、350ms评估、当前任务加分与切换阈值；不复制 Godot 节点。调试输出各因素、分数和决策理由。

## MiniBistro

阅读 [README](https://github.com/MajestyHenius/MiniBistro)、[ChefBehavior.cs](https://github.com/MajestyHenius/MiniBistro/blob/main/Assets/Scripts/NPC/ChefBehavior.cs)、[NPCBehavior.cs](https://github.com/MajestyHenius/MiniBistro/blob/main/Assets/Scripts/NPC/NPCBehavior.cs)。厨师的 ProcessOrder 按 TakeFood、Prepare、Cook、Serve 前往工作站并等待；SimpleMove 负责移动。服务员有独立的动作、状态和实时决策入口，还使用 RestaurantManager 的预约接口。借鉴高层选择与低层执行分离、任务生命周期和共享资源概念。其服务员决策使用大模型，不将它误称为离线Utility实现。

## 不采用

不复制 Godot/GDExtension/Unity/MiniBistro 代码，不引入上述引擎、LLM员工逻辑、LangChain、Spring AI或Spring Boot。已有每日经营事件可保留其可选网络实现；机器人不调用该系统或任何模型。

## MouseCafe实现方案

```mermaid
flowchart TD
  P[RobotPerception] --> U[UtilityDecisionSystem]
  U --> T[RecipeTaskPlanner]
  T --> R[MachineReservationManager]
  R --> N[NavigationGraph / A*]
  N --> F[RobotStateMachine / RobotNavigator]
  F --> V[RobotAssistantRenderer]
  F --> P
```

本项目自行设计的评分：clamp(0.50 urgency + 0.20 progress + 0.20 availability + 0.20 commitment - 0.10 travel, 0, 1)。各因素归一化；已有杯子或加工占用时优先完成，空手才允许分数超过切换阈值的任务替换。设备每个机头独立预约与占用，玩家可打破尚未使用的预约；开始加工后按杯子所有者保护。节点图缓存，跨台面使用带额外代价的BOOST_JUMP边。全部属于MouseCafe自行实现的设计，未声称参考项目提供相同公式或导航结构。
