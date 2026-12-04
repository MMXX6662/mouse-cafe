# MouseCafe v0.8 AI Robot Barista

This is a real-time game AI agent. Uses Utility AI, Environment Perception, Task Planning, Finite State Machine, Resource Reservation, A* Pathfinding and Dynamic Replanning. Does NOT rely on LLM, GPT, Claude, DeepSeek or local large models.

## 购买与部署

主菜单 → 商店 → A/D 走到流动补给车大鼠老板 → E → 特殊商品 → AI咖啡机器人助手。8000 金币，永久拥有；服务端校验余额、幂等请求、重复购买，并沿用 MySQL 账户资产持久化。没有新增数据库表；已有 V0.7 数据可以继续加载。

购买后在有员工容量的分店自动部署，最多一台 ROBOT_01。按用户 2026-10-04 最新要求，老街容量从 0 改为 1；其余依次为山谷 1、雪山 1、海港 2、海岛 2、欧洲 3。机器人数组、ID及预约归属支持以后多机器人，V0.8仍限制一台。玩家始终控制鼠鼠，机器人只有53px，约玩家66px的80%。

## 决策与任务

RobotPerception 采集实际订单、剩余耐心、制作进度、剩余步骤、工作站机头状态、玩家占用、预约、自身杯子、位置和分店。UtilityDecisionSystem 每350ms评价候选订单；设备冲突、任务失效和完成会请求立即重评。

score = clamp(0.50 urgency + 0.20 progress + 0.20 availability + 0.20 commitment - 0.10 travel, 0, 1)。urgency使用连续sigmoid：1/(1+exp((seconds-30)/10))；无限耐心首单为0.1。progress为已完成步骤比例；availability为所需加工设备中至少一个机头可用的比例；commitment为当前任务1/其他0；travel为估计曼哈顿及垂直距离/2200，截断到[0,1]。阈值、权重、速度集中于RobotAiConfig。

当前任务有杯子、正在加工或上升时保留承诺；空手才能在候选高出0.12时切换。不会抛弃接近完成的半杯饮品追逐分数小变化。RecipeTaskPlanner读取现有RecipeConfig及订单所需配方，本版仅支持美式、拿铁；复杂糖浆/冰饮留给玩家。

## 状态机与寻路

状态包括 IDLE、SELECT_TASK、MOVE_TO_CUP_RACK、GET_CUP、MOVE_TO_MACHINE、RESERVE_MACHINE、USE_MACHINE、WAIT_MACHINE、MOVE_TO_WINDOW、DELIVER、BOOST_JUMP、REPLAN、RECOVER。先去窗口接单，再按步骤取杯、萃取、加水或奶、交付。高层只选任务，FSM执行，RobotNavigator移动。

NavigationGraph缓存当前场景的台面、箱子及工作站节点。A*只在目标变化时运行；地面步行边被箱子切分，跨平台走带额外110代价的BOOST_JUMP边。RobotNavigator先上升、少量横向移动，再减速下降至落点；不是瞬移。图适配本版共用咖啡店场景；新增地图必须提供对应安全图，不能假设新平台仍沿用本图。

## 共享资源与重规划

每个设备机头分别预约，双头机两个机头独立。玩家可以使用机器人尚未加工的预约机头，预约立即解除；机器人改用另一个空闲机头，没有空机头时等待。真正开始加工后记录杯子owner，双方不能取走对方的杯子。机器人只清理自己占用的杯子和预约。订单soft claim记录NONE/PLAYER/ROBOT_01，玩家仍可以制作并抢先交付；订单消失、超时或被玩家认领时取消任务，清理半成品并重新决策。真实收益与结算仍由已有后端处理。

## 渲染与暂停

使用用户现有中文部件：主体、前后轮、左右臂、三种杯子、背部推进装置与点火版。轮子角度由水平位移/半径累加，停止不转；机身移动bob约1px、倾斜约1.5度；各臂独立pivot。杯子统一9×10及握持锚点，推进器安装背部，点火版允许火焰向下延伸，外壳锚点稳定。PNG原文件不修改或重命名。

机器人与设备共用可暂停的game.clock；暂停时不更新FSM、导航、轮子、身体与加工，恢复继续。异步接单/交付响应使用任务代数校验，旧任务响应不能复活已取消任务。终止营业清理机器人本日状态；机器人资产永久保留。

## 答辩调试

营业画面点击“AI 调试”打开或关闭面板。显示 State、Task、Target、Cup、Reserved、Utility Scores及归一化因素、决策理由。面板默认隐藏，以每100ms的既有UI刷新节奏更新；不在每帧扫描DOM或寻路。

## 离线范围和技术栈

机器人没有在线模型请求，断开互联网后仍可在本机Tomcat/MySQL与浏览器中工作。沿用JDK21、Maven、传统SpringMVC WAR、原生JavaScript；没有Spring Boot或Spring AI。既有“每日经营事件”仍有可选DeepSeek功能及本地fallback，它与机器人决策独立。实时执行需要低延迟、确定性、稳定、可解释和离线能力，因此采用Utility AI。

参考研究与出处见AI_REFERENCE_NOTES.md。测试与实际验收见VERIFICATION.md。

## 任务书 22 项交付汇报

1. Utility_AI_GDExtension：研究 Sensors、Considerations、Behaviour 评分以及 evaluate/update 分离、思考间隔、当前行为偏置与调试。
2. MiniBistro：研究 ChefBehavior 的 TakeFood/Prepare/Cook/Serve 流程、NPCBehavior 服务状态与资源预约。该项目实际使用 Unity 与 LLM，未将其误述为纯规则 AI。
3. 借鉴感知与决策分离、持续因素评分、分阶段执行、资源预约和任务承诺；本版公式与 JavaScript 实现独立编写。
4. 没有采用 Godot/Unity、在线 LLM、原项目代码或其模型提示词。
5. 架构：Perception → Utility → RecipeTaskPlanner → FSM → Reservation + Navigator → Renderer。
6. 公式：clamp(0.50 urgency + 0.20 progress + 0.20 availability + 0.20 commitment − 0.10 travel, 0, 1)。
7. Considerations：剩余耐心、步骤进度、所需设备可用率、当前任务承诺、预计距离，均连续归一化。
8. Robot FSM：空闲/选择、移动/取杯、预约/使用/等待机器、窗口交付、推进跳跃、重规划/恢复。
9. NavigationGraph：缓存当前场景节点与安全边；A* 在目标变化时运行，步行与推进边有不同代价。
10. 推进器：BOOST_JUMP 上升阶段显示点火部件，经过上升、横移、落地继续任务；不瞬移。
11. Machine Reservation：按设备与机头编号预约，玩家优先，加工后按 owner 隔离饮品。
12. Replan：订单消失、超时、玩家抢先认领、设备预约失效时取消或换机头；没有资源时等待。
13. 当前饮品：美式、拿铁。
14. 购买：流动商店大鼠老板 → E → 特殊商品 → 8000 金币永久机器人。
15. 分店容量：老街/山谷/雪山为 1，海港/海岛为 2，欧洲为 3；本版实际仍最多 1 台，容量零不生成。
16. Debug：营业画面“AI 调试”按钮，显示评分因素、理由、任务、状态和预约。
17. 机器人不使用 LLM。
18. 机器人可离线运作，但需要本机 Tomcat 与 MySQL；已有可选每日事件联网功能与机器人独立。
19. 没有 Spring Boot，沿用传统 SpringMVC WAR。
20. 没有 Spring AI。
21. 所有 11 张机器人素材 HTTP 200，浏览器未出现机器人素材 404。
22. 实际 `mvn clean package` 为 BUILD SUCCESS，36 项 Java 测试通过；浏览器自主美式/拿铁、重启恢复与老街部署通过。
