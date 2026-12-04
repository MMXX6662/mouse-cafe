# V0.9 MyBatis 接入说明

本次直接修改现有 v0.9.0，技术栈为 Spring + Spring MVC + MyBatis + MySQL，仍使用 JDK 21、Maven、Tomcat 10.1 与 WAR 部署。没有改为 Spring Boot，也没有增加前端构建要求。

## 实际接入范围

| Mapper | 负责的数据 | 调用方 |
|---|---|---|
| AccountMapper | 注册、登录、账号查询 | AccountStore |
| ProgressMapper | 玩家 JSON 快照、账户级行锁 | PlayerStore |
| OperationMapper | 金币、分店、库存、原料包、权益、回执、日结 | OperationRepository |
| BusinessEventMapper | 每日事件、兜底预留、MySQL 命名锁 | BusinessEventStore |

接口位于 `src/main/java/com/mousecafe/mapper`，对应 SQL 位于 `src/main/resources/mappers`。四组 Mapper 都在实际业务路径使用，不是只添加依赖或演示接口。正式业务 Java 不再直接调用 JdbcTemplate、Connection 或 PreparedStatement。

`spring-jdbc` 仍用于 Spring 的数据库事务基础设施，并不表示业务仍绕过 MyBatis。测试中的 JdbcTemplate 只用于准备独立测试数据、查询数据库实际结果；业务动作使用真实 Mapper。

## 配置与事务

- `PersistenceConfig` 创建 SqlSessionFactory、事务管理器并扫描普通 Mapper。
- MyBatis 3.5.19，MyBatis-Spring 3.0.5；后者使用兼容 Spring 6 的 3.0 系列。
- 普通业务使用 MyBatis-Spring 管理 SqlSession，共享 Spring 的事务连接。
- `PlayerStore.execute` 是玩家读写事务边界。先取得该账号快照行的排他锁，再读写金币、库存、权益、回执和快照。任何一步失败，整个事务回滚。
- 保留“先写入取得排他锁，再 FOR UPDATE”的顺序，避免双标签页同时初始化造成共享锁升级死锁。
- 不开启二级缓存，一级缓存限定在单条语句内，避免经营状态或锁查询返回过期结果。
- `BusinessEventStore` 使用专门的 SqlSessionFactory 和一次性独立自动提交会话。GET_LOCK、查询、预留、更新、RELEASE_LOCK 都使用同一物理连接。先保存兜底事件，再访问 AI；外层营业事务失败不撤销兜底记录，避免重试重抽。

官方依据：[MyBatis-Spring 兼容矩阵](https://mybatis.org/spring/)、[MyBatis 会话与缓存说明](https://mybatis.org/mybatis-3/java-api.html)。

## 代码整理与优化

1. SQL 从业务 Java 分离到 XML；参数统一使用 `#{...}` 绑定，不用 `${...}` 拼接用户输入。
2. 查询结果使用具名 record，不再通过 `Map<String,Object>`、数字强转和字符串列名组装存档。
3. 分店恢复拆为钱包权益、新分店初始化、存档恢复、库存保存等方法；采用明确的 userId、branchId、player 命名。
4. 登录一次读取账号及密码哈希，通过校验后直接返回用户资料，省去原来的第二次查询。BCrypt、长度校验和大小写规则保留。
5. 库存、配方、分店权益和设备保存使用多行 SQL，减少逐项执行的数据库往返。未声称做过吞吐量基准测试。
6. INSERT 全部显式列名，清理过时的“经营数据仅保存在会话”注释，并整理 Maven XML、Java 和 Mapper SQL 的格式。

## 升级与数据兼容

已有 V0.9：备份数据库，重新 Maven 构建并替换 WAR，完整重启 Tomcat。**无需重建库、执行新迁移或删除存档。** 本次没有改变表结构、JSON 字段、素材、前端玩法或接口地址。

从 V0.8 或全新数据库开始，仍按 README 执行原有建表/增量迁移步骤；本次 MyBatis 接入不替代那份迁移。

运行配置仍为 `src/main/resources/app.properties` 与 MYSQL_URL、MYSQL_USER、MYSQL_PASSWORD 环境变量。分发 ZIP/WAR 清空数据库密码默认值，本机已有配置不覆盖。未来迁移数据库仍需适配 MySQL SQL 和命名锁，不宣称仅更换连接参数即可迁移。

## 验证方式

完整构建时设置隔离库 MYSQL_TEST_URL，再执行 `mvn clean package`。默认不设置隔离库时，依赖 MySQL 的测试会跳过；因此不能把未设置变量的构建声称为完整数据库回归。

原有回归覆盖 HTTP 登录注册、订单制杯、账户与分店隔离、老街旧规则、山谷库存、升级、日结幂等、抽奖并发以及每日事件。新增 MyBatisTransactionTest 验证：

- 库存写入中途失败，钱包、分店状态、仓库、快照、回执、日结同时回滚。
- 外层营业事务回滚后，独立事件兜底仍存在；新 Store 重试不再次调用 AI。

最新构建与浏览器实际结果见 `VERIFICATION_MYBATIS.md`；历史 V0.9 视觉与经营验收记录仍保留。
