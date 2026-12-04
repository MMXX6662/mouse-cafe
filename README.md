# MouseCafe v0.9 — 山谷小镇、仓储与营业循环

当前为 MyBatis 接入版：Spring + Spring MVC + MyBatis + MySQL（SSM），实际业务 SQL 已迁入 Mapper XML。配置、事务与代码结构见 [PERSISTENCE_MYBATIS.md](PERSISTENCE_MYBATIS.md)，本轮实测见 [VERIFICATION_MYBATIS.md](VERIFICATION_MYBATIS.md)。已有 V0.9 无需新增 SQL 迁移。

> 本次为 v0.9.0 综合修复版。老街持续经营与山谷每日营业循环分别运行；实际验收范围见 VERIFICATION_V0.9.md。
基于 V0.8 原工程扩展。仍是 JDK 21 + Maven + 传统 Spring MVC WAR + Tomcat 10.1 + MySQL，不是 Spring Boot 工程；没有 Application main 启动入口，不需要 Node/npm/Python。

## Windows 一键游玩

1. 安装并打开 Docker Desktop（Linux 容器模式），等引擎就绪。电脑上只需这个运行环境。
2. 将整个项目解压到一个文件夹，双击 **start.cmd**。首次启动需要联网下载运行环境和 Maven 依赖，请保持窗口打开。
3. 首页就绪后会自动打开 **http://localhost:18080/cafe**。以后双击同一脚本即可继续。

账号、金币、库存和经营记录存放在 Docker 的 MySQL 数据卷 `mouse-cafe_saves`。关闭浏览器后服务仍在运行；要停止，在项目文件夹的终端运行 `docker compose stop`。再次启动会复用该卷。请保留首次运行生成的隐藏配置文件 `.env`，其中是本机数据库密码。请勿上传该文件、删除数据卷或运行 `docker compose down -v`。

**原来已经有存档？** 首次一键启动会新建独立的数据库。要继续使用原有 MySQL，请按下面第 1、2 节连接原库。全新手动安装可在 MySQL Workbench 或 Navicat 用管理员连接依次打开并执行 `src/main/resources/schema.sql` 和 `src/main/resources/db/migrate-v0.9.sql`，再按“全新数据库”一节创建应用账号。Docker 版会在空数据卷上自动执行这两份脚本。

## 1. 手动安装、导入和运行

- JDK 21；Maven 3.9+；Tomcat 10.1.x（测试 10.1.60，不能用 Tomcat 9）；MySQL 8.0.28+；现代浏览器。
- IDEA 2024.3+，Open 解压后直接包含 pom.xml、src、README.md 的 mouse-cafe-v0.9 目录。Project SDK 与 Maven Runner 选择 JDK 21。
- **先按第 2 节备份并迁移数据库，再启动新版本。**
- Maven Lifecycle：clean → package，生成 target/ROOT.war。
- IDEA：Run → Edit Configurations → Tomcat Server → Local，选择 Tomcat 10.1、JDK 21；Deployment 添加本项目 war exploded 或 ROOT.war，Application context 必须为 `/`。
- 环境变量配置在 Tomcat 运行配置的 Startup/Connection → Startup → Environment variables：

| 变量 | 内容 |
|---|---|
| MYSQL_URL | jdbc:mysql://127.0.0.1:3306/mouse_cafe?characterEncoding=UTF-8&serverTimezone=Asia/Shanghai |
| MYSQL_USER | mousecafe |
| MYSQL_PASSWORD | 你自己的数据库密码 |
| DEEPSEEK_API_KEY | 可选，不配置时使用本地每日事件 |
| DEEPSEEK_MODEL | 可选，使用账户实际支持的模型 ID |

读取位置 src/main/resources/app.properties。交付 ZIP 不保存本机密码或 API Key。
启动后访问 **http://localhost:8080/cafe**，页面版本应为 v0.9.0。
没有 IDEA Tomcat 集成时，将 ROOT.war 放入独立 Tomcat 的 webapps，先备份并移走已有欢迎 ROOT 应用，配置上述环境变量后执行 bin/catalina.bat run。
更新先停止旧 Tomcat，再替换本项目应用并完整重启，避免旧 exploded 工件仍指向 v0.8。
端口占用可在 IDEA HTTP port 或 Tomcat conf/server.xml 的 HTTP Connector port 中修改，并同步修改访问地址。

## 2. 数据库备份与增量迁移

### 已有 V0.8 数据

先停止游戏服务，用 MySQL 管理员执行备份（替换输出目录）：

```text
mysqldump -h 127.0.0.1 -P 3306 -u root -p --single-transaction --databases mouse_cafe --result-file=D:/backup/mouse_cafe_before_v09.sql
```

Navicat 中选择现有连接，打开 `src/main/resources/db/migrate-v0.9.sql` 并执行。使用有建表与 ALTER 权限的管理员，运行账户不必长期持有这些权限。
脚本保留 cafe_users、cafe_progress 和 business_events，不执行 DROP TABLE/TRUNCATE。会为 business_events 增加 branch_id，调整主键使各分店同一天独立；旧事件标记 OLD_STREET。迁移脚本可以重复执行。
如果你实际只有单数 business_event 或其他自定义表结构，请先核对，不要删除改名来强行套用脚本。

旧 wallet.coins 是可消费金币；game.money 是已计入钱包的今日收入，迁移只读取 wallet.coins，**不相加**。原有皮肤、设备权益、配方、分店、故事状态保留。
钱包、配方和分店解锁由 SQL 导入；原有共享经营快照在账户首次访问 V0.9 时，在行锁事务中导入原 currentBranchId 对应分店一次。其他分店建立独立经营状态（仅山谷使用第 1 天准备阶段），不复制另一分店的收益或库存。
旧已购设备保留为全局权益，原分店保留安装配置。其他分店可在商店点击“安装到当前分店”，容量等级和原料不会跨店复制。
旧 JSON 保留为兼容镜像与皮肤/抽奖资料，不删除；V0.9 钱包及仓储以新增关系表为准，不能再靠修改 payload.wallet.coins 调整实际余额。
如需回退版本，应停止服务并恢复事先备份，不建议将新表直接删掉或让旧版本继续写入升级后的库。

### 已有 V0.9 数据

本次修复没有新增数据库表或删除数据，不需要重新初始化。先备份现有库，再部署新 WAR。旧老街分店残留的准备/打烊阶段在读取时恢复为持续经营，金币和权益不重置；山谷库存、日期和事件保留。回退应使用部署前的完整数据库备份，不要让旧 WAR 写入修复版存档。

### 全新数据库

先用管理员执行 src/main/resources/schema.sql，再执行 db/migrate-v0.9.sql。
没有应用数据库用户时创建自己的用户并授权（用自己的密码，不要提交真实密码）：

```sql
CREATE USER 'mousecafe'@'localhost' IDENTIFIED BY '替换成你自己的密码';
GRANT SELECT, INSERT, UPDATE, DELETE ON mouse_cafe.* TO 'mousecafe'@'localhost';
```

已有同名用户不要重复 CREATE USER。日常备份整个 mouse_cafe，而不只备份 payload；迁移后清空进度属于删除数据，不是排错步骤。

## 3. 玩法

首次访问先选择 English / 汉语，再进入登录/创建用户和主菜单。语言偏好保存于当前浏览器；刷新、重登不重复询问，可在设置修改。已有有效语言偏好的浏览器直接沿用。

登录 → 主菜单 → 开始游戏 → 世界地图 → 已解锁分店。老街场景保留，山谷是独立双层分店；其他分店仍标明开发阶段。

- A/D 移动；Space 跳跃；E 设备/窗口/仓库/营业牌交互；Q 放下原料；R 查看当前设备容量。
- 山谷左侧楼梯用 A/D 上楼，进入上端平台后可向右进入仓库；下楼时靠近二层楼梯口（逻辑横坐标55～205）按一次 S，角色会自动走到入口并沿楼梯下到底层，不需要同时按右，也不传送。Space可中断下楼起跳。楼梯与楼板碰撞使用逻辑配置，不根据 PNG 透明边界推断。
- 二楼四个货架分别领取咖啡豆、水、焦糖糖浆、香草糖浆。一次一种，最多领取足够补满该设备的数量；库存不足则部分领取。携带减速 15%，仍可跳跃。
- 携带原料到对应设备按 E 补货。余料保留；类型不符拒绝。Q 只允许在平整楼面放下，分店最多一个地面包，E 重新拾取；原料包留在实际放下的位置，不自动移到固定坐标。
- 仓库、设备余料、容量、携带和地面包均按分店保存。日结不清空旧库存或地面包，也不会免费补满设备。
- **老街：**进入即接单，基础原料无限，无营业倒计时、营业牌、仓储、打烊或每日结算；商店沿用旧规则。
- **以下阶段仅适用于山谷：**
- 每天 PREPARING 自由准备：无正式订单、不计营业时间，可整理库存、安装/购买设备配方、升级容量。准备完成到营业牌 E，或点击 HUD 的“营业牌”，确认开业。
- OPEN：正式营业，山谷默认 300 秒。正常制作、消耗与交付，可以补货；不能买设备/配方、不能升级、不能提前结束营业。
- CLOSING：停发新单和接单，未接订单离开；已接订单继续制作。原耐心继续计时，清场最多 90 游戏秒，首单无限耐心也不能无限拖延打烊。
- SETTLEMENT：查看每日统计并确认，日期只增加一次、补给只发放一次，然后直接进入次日自由准备。成功交付时金币已入账，结算不再重复发金币。
- 暂停、设置、商店、地图仍沿用原入口。返回地图会保存并暂停当前分店，不会冒充提前打烊；回来继续原营业状态。普通设备弹窗不暂停营业计时，真正暂停菜单会冻结逻辑时间。

### 配置

分店模式由真实 branchId 决定：src/main/java/com/mousecafe/config/BranchRules.java。只有 VALLEY_TOWN 启用每日循环，OLD_STREET 不读取营业时长。
山谷时长、原料与容量配置：src/main/java/com/mousecafe/config/OperationsConfig.java。
仓库每种上限 100；每日免费补给：豆 24、水 30、两种糖浆各 12。
咖啡容量 8，每级 +4；水 10，每级 +5；两种糖浆分别 6，每级 +3；最多 5 级。第 1→2 级 200 金币，随后 400/600/800。升级不补满、不清空原料。
本版牛奶与冰不加入仓储类型，仍依照原设备与配方使用。

### AI 机器人和皮肤

机器人用原中文素材中的主体、前后轮、左右机械臂、托盘、杯子和推进装置分层组装；轮子覆盖匹配轮毂，机械臂与托盘杯子共享动作锚点，推进时切换点火素材。保留 V0.8 的本地 Utility AI 机器人；老街、山谷都可部署。山谷机器人使用同层导航和后端制杯、库存，缺料时等待玩家补货，不自动去仓库搬运。仍只支持美式和拿铁。
搬运素材只有默认鼠鼠动作，因此搬原料时暂用默认抱物姿态；已装备皮肤权益与装备状态不变，放下后恢复原皮肤。所有原料共用动作并叠加物品图。
老街不用手动补料，原平台、窗口、设备、皮肤、抽奖与接单逻辑继续使用。

### 场景与每日事件

山谷使用 1.12 倍统一世界相机，HUD 独立显示。工作台作为后景操作台，玩家与机器人走在前方通道，台面与柜体不再重绘到人物身上。本轮山谷设备外观缩小15%，交互范围与加工时间不变。山谷大窗口安排熊，小窗口轮换狐狸/猫，三类顾客整体缩小；设备、货架、窗口不显示永久名称框；靠近货架显示剩余量，R 面板查看设备容量与库存。咖啡馆不再放置商人 NPC，商店按钮仍保留。山谷营业中可以浏览商店，设备/配方/机器人安装与购买、容量升级仍由服务端限制。

山谷从第一天起生成当天事件；未配置 AI Key 时采用合法本地事件。事件按用户、分店、日期唯一保存。弹窗展示名称、来源与实际系数，关闭后可用 HUD 的“今日事件”查看。老街保留原先首日无事件、已有后续营业日恢复事件的规则，不套用山谷倒计时。

## 4. Navicat 验证

用自己的 user_id 查询，不要在正式库中使用测试账户数据：

```sql
SELECT id,username FROM cafe_users;
SELECT * FROM player_wallet WHERE user_id=你的用户编号;
SELECT * FROM branch_operation WHERE user_id=你的用户编号;
SELECT * FROM branch_warehouse WHERE user_id=你的用户编号;
SELECT * FROM branch_device_stock WHERE user_id=你的用户编号;
SELECT * FROM branch_material_package WHERE user_id=你的用户编号;
SELECT * FROM branch_equipment WHERE user_id=你的用户编号;
SELECT * FROM player_recipe WHERE user_id=你的用户编号;
SELECT * FROM player_branch_access WHERE user_id=你的用户编号;
SELECT * FROM branch_daily_record WHERE user_id=你的用户编号;
SELECT user_id,branch_id,day_number,event_id FROM business_events WHERE user_id=你的用户编号;
```

对比领取前后的仓库、carried 包；补货后 carried 减少、device amount 增加；加工后对应设备减少 1；升级钱包减少且 level/capacity 改变、amount 不变。
operation_receipt 是幂等操作记录，重复 request_id 不能再扣费或转移资源。branch_daily_record 主键限制每店每日一条。
刷新/重登后再查询，日期、金币、容量、库存与地面包应相同。另一账号只能由后端取得自己 session 的 user_id，不能通过请求提交别人的编号获取数据。

## 5. 文档与测试

BASELINE_AUDIT.md 记录真实审计和备份边界；CHANGELOG_V0.9.md 列出最终修改文件；VERIFICATION_V0.9.md 记录实际测试与限制。
运行 Java 测试可用 `mvn clean package`。隔离 MySQL 测试需要 MYSQL_TEST_URL 指向专用测试库，已执行两份初始化 SQL，使用测试类约定的测试管理员；不要指向正式存档。
前端几何与机器人测试位于 src/test/frontend；Node 仅供开发验证，不是游戏运行依赖。

