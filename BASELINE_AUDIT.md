# V0.9 基线审计（2026-10-18）

基线为工作区 mouse-cafe-v0.8，不是重新创建空项目。修改在 mouse-cafe-v0.9 进行。
源码备份：工作区 qa-v0.9/baseline-v0.8.zip；测试库备份：qa-v0.9/baseline-qa.sql。两者不进入交付包。
实际正式数据库 3306 未运行，未对其执行任何操作；不能声称已经备份用户正式库。正式升级前必须按 README 用管理员备份。

## 已核实配置

- JDK 21、Maven 3.9.11、Spring MVC 6.2.11、Spring JDBC、Thymeleaf、Jackson、BCrypt、MySQL JDBC、HikariCP，WAR 名称 ROOT。
- 外部 Tomcat 10.1；测试实例 10.1.60，端口 18090。项目没有 Spring Boot / Spring AI，也不新增前端构建工具。
- 独立 MySQL 8.0.28 测试实例 13307。实际旧表为 cafe_users、cafe_progress、business_events；最后一个是复数，与任务书示例不同。
- 旧 cafe_progress.payload 包含 wallet、game、unlockedBranches、currentBranchId、introStoryPlayed 和营业会话。
- wallet.coins 是可消费余额；game.money 是当日收入，交付时已加到钱包，迁移不能相加。

## 原有实际实现

MouseCafe 菜单/账户、地图与六个分店解锁、原有老街平台碰撞/跳跃、两机头加工、接单/交付、熊狐猫顾客、升级设备/配方、皮肤动画/特效、单抽/十连抽、作弊码、中文/英文、暂停、每日事件及 Utility AI 机器人均在源码中实际存在。
山谷及其他未完成分店实际复用 DEVELOPMENT_CAFE，没有独立山谷建筑与仓储；不把素材包里的新美术认定为已完成功能。
原料携带、仓储、营业四状态、自动楼梯、容量升级均为本版新增。

## 前端和存储边界

1280×720 逻辑 Canvas + CanvasViewport；资源按原中文路径引用，SkinLoader 管理裁切与动画。
Game/Renderer/InteractionSystem/Machine/OrderManager 承担运行逻辑，MenuApp/WorldMap/ProductView 提供外围入口。
localStorage 原用于语言、声音/特效设置、未展示完的抽奖请求；不是账号与金币权威来源。
V0.9 sessionStorage 只保存待确认的库存操作请求编号，实际结果仍由 MySQL operation_receipt 决定。

## 素材

图标.zip 位于工作区根目录（348406341 字节）；核实包含新山谷背景与搬运帧。
只从已解压的同名目录选入山谷 10 PNG + 搬运 10 PNG，不复制整包。
原始中文文件名和 PNG 保留；透明边界仅在加载时裁切。
已实际查看背景及搬运动作联络图：跳跃1腿收起用于上升、跳跃3用于滞空、跳跃2伸展腿用于下落；不单凭名字决定。

## 基线证据与修改模块

V0.8 实际 mvn clean package 成功，36 项测试通过，日志保存在 qa-v0.9/baseline-build.log。
服务端主要修改：PlayerStore/OperationRepository、RunService/OperationsService、BranchService、ShopService、BusinessEventStore、OperationsController、GameState/BranchOperation/DrinkComposition/ServeDrinkRequest、OperationsConfig/BranchConfig。
前端主要修改：Game/Renderer/InteractionSystem/Machine 适配层、Player/InputManager、OrderManager、MenuApp/WorldMap/ProductView、RobotAssistant/RobotStateMachine/NavigationGraph；新增 ValleyScene/ValleyAssets/ValleyRenderer/OperationsClient 和 operations.css。
具体最终文件清单见 CHANGELOG_V0.9.md。
