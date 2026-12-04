# MouseCafe v0.9.0 综合修复（2026-10-19）

本次直接修复现有 v0.9，未升级版本、未切换框架、未修改原始中文素材。修改前源码备份保存在工作区 qa-v0.9/repair-20261019-before.zip，未放入交付包。

## 缺陷、根因与修复

| 问题 | 实际根因 | 修复 |
|---|---|---|
| 老街出现准备、150秒倒计时和日结 | RunService/OperationsService 将所有分店统一套入营业状态机，旧关系快照可能保存 PREPARING/OPEN/CLOSING | BranchRules 按真实 VALLEY_TOWN 选择日循环；老街前后端持续经营，读取旧阶段时归一为 CONTINUOUS，不消耗库存，不强制打烊；开业/日结端点拒绝老街请求 |
| 刷新/切店时状态不一致 | 无分店校验的心跳响应、旧状态回写，开业后准备提示仍保留6秒 | 设置分店后再加载；按 runId、branchId、递增 revision 拒绝旧响应；阶段变化立即清理旧提示，HUD/订单/营业牌读取同一服务端状态 |
| 鼠鼠埋入柜体 | 柜体下缘603与脚底560相交，随后又把545以下柜体重绘到人物上 | 工作台放在后景，柜体底部对齐560，设备落在台面502；人物/原料包在前方通道完整绘制，删除切半身的二次遮挡。不是给家具增加不可解释的实体墙 |
| 机器人零件重复、杯子悬浮 | 主体PNG已经含轮子、肩关节和手臂，却再叠加独立轮/臂素材 | 后续按用户反馈改为完整分部件组装：主体、双轮、双臂、托盘和推进器；独立轮贴合原轮毂，杯子跟随托盘动作，左右整体翻转，不重写 Utility AI |
| 顾客入窗先露脚/半身突变 | 全身行走PNG与半身情绪PNG混用，绘制大小与窗口可见区域不一致 | 统一窗口半身呈现；入场/停下/离场复用等待半身图，路径和轻微位移仍连续；各物种和高低窗口使用固定锚点与可见尺寸 |
| 常驻标签遮挡画面 | 两个 Renderer 逐对象 label，货架与设备库存另外写入常驻HUD | 删除设备/窗口/营业牌/NPC永久标签与完整库存列表；靠近货架才显示数量，R面板查看设备库存；咖啡馆移除商人，资源不删，独立商店保留 |
| 山谷主体偏小 | 固定1280×720直出世界 | 1.12倍统一相机作用于背景、角色、设备、原料与顾客，UI独立。仅山谷使用 |
| 事件看不到 | 第一天不创建，后续必须有previousStats，且恢复OPEN时不展示；关闭后无重看入口 | 山谷首日起使用持久化事件；缺少历史统计时安全生成；显示实际效果系数与本地来源，HUD增加今日事件；同日恢复不重随机 |
| 原料包放下后瞬移 | DROP把柜台附近坐标强制改成990 | 采用一致前景通道后保留实际落点；仍检查平整地面、有限坐标及单包约束 |
| 营业中商店按钮不能打开 | 前端直接禁止进入整间商店 | 允许打开浏览；山谷非准备阶段的设备/配方/机器人购买安装和容量升级仍有前后端限制，抽奖券不受设备购买限制 |

| 缺料机器人反复开机提示 | 失败后立即重规划并再次启动同一空库存设备 | WAIT_STOCK 保留当前杯子、释放占用，库存恢复才继续；通过真实搬运补货后交付验证 |
| 玩家与机器人在设备处重叠 | 两者都使用设备中心作为站位 | 山谷机器人操作点移到设备侧面36逻辑像素，后端距离检查不放宽，老街导航保持原样 |
| 已交付订单离开时误报超时 | 离开状态同时用于成功和失败，成功订单重新进入订单卡列表 | Customer记录fulfilled，已交付订单从卡片中持续排除；真正超时仍显示 |
| 事件候选或打烊恢复不正确 | 使用全局购买权益推断本店设备，关闭营业后仍等待事件确认 | 按当前分店安装设备筛选候选；只在实际展示事件的阶段等待确认 |

## 数据与兼容边界

- 本次无新增表、无删除/重置 SQL；保留原 V0.9 关系表、金币、权益、配方、分店和库存。
- GameState增加operationRevision用于接口新旧排序；旧JSON缺省为0。
- 旧老街残留阶段归一为持续经营；不把其收入再加到钱包。
- 原233个素材文件逐个SHA256比较：全部未改动，文件名、中文目录均保留。
- 从V0.8升级仍需原 migrate-v0.9.sql；已有V0.9直接备份后部署，无需重新初始化。

## 本轮修改文件

- `src/main/java/com/mousecafe/config/BranchRules.java`
- `src/main/java/com/mousecafe/config/ReleaseConfig.java`
- `src/main/java/com/mousecafe/model/GameState.java`
- `src/main/java/com/mousecafe/service/GameService.java`
- `src/main/java/com/mousecafe/service/OperationRepository.java`
- `src/main/java/com/mousecafe/service/OperationsService.java`
- `src/main/java/com/mousecafe/service/RunService.java`
- `src/main/java/com/mousecafe/service/ShopService.java`
- `src/main/resources/static/css/operations.css`
- `src/main/resources/static/js/game/Customer.js`
- `src/main/resources/static/js/game/OrderManager.js`
- `src/main/resources/static/js/game/CustomerRenderer.js`
- `src/main/resources/static/js/game/Game.js`
- `src/main/resources/static/js/game/InteractionSystem.js`
- `src/main/resources/static/js/game/OperationsClient.js`
- `src/main/resources/static/js/game/Renderer.js`
- `src/main/resources/static/js/game/ValleyAssets.js`
- `src/main/resources/static/js/game/ValleyCamera.js`
- `src/main/resources/static/js/game/ValleyRenderer.js`
- `src/main/resources/static/js/game/ValleyScene.js`
- `src/main/resources/static/js/menu/MenuApp.js`
- `src/main/resources/static/js/robot/RobotAssistantRenderer.js`
- `src/main/resources/static/js/robot/NavigationGraph.js`
- `src/main/resources/static/js/robot/RobotStateMachine.js`
- `src/main/resources/static/js/shop/ProductView.js`
- `src/test/frontend/operation-retries.mjs`
- `src/test/frontend/repair-regressions.mjs`
- `src/test/frontend/valley.mjs`
- `src/test/frontend/robot-ai.mjs`
- `src/test/java/com/mousecafe/service/BusinessEventPersistenceTest.java`
- `src/test/java/com/mousecafe/GameIntegrationTest.java`
- `src/test/java/com/mousecafe/service/ValleyOperationsTest.java`
- `README.md`、`CHANGELOG_V0.9.md`、`VERIFICATION_V0.9.md`：运行与实际验收记录。

构建和浏览器结果、未覆盖边界以 VERIFICATION_V0.9.md 为准。

## 本轮追加调整

- 二楼楼梯入口附近按一次 S 自动沿实际楼梯下到一楼；不要求到最左端再按右，支持携带物品并保持减速。
- 山谷设备外观再缩小15%，设备位置、交互范围与配方时间保留。
- 顾客缩小，山谷新生成与刷新恢复均按大窗熊、小窗狐狸/猫分配。
- 机器人恢复原11张素材的分层组装，轮子转动、机械臂/托盘共用锚点、推进器点火切换。

- 首次访问增加双语语言选择首屏，选择保存到本机浏览器，设置入口继续有效；已有偏好不强制重选。
- 格式整理68个源代码与测试文件，统一4空格缩进与换行；新增language-welcome.mjs回归。
