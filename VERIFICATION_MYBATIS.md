# V0.9.0 MyBatis 接入验收（2026-10-26）

## 环境与范围

- JDK 21、Maven 3.9.11、Spring MVC 6.2.11、MyBatis 3.5.19、MyBatis-Spring 3.0.5、MySQL 8.0.28、Tomcat 10.1.60。
- 测试服务使用18090，数据库使用独立127.0.0.1:13307。没有访问正式3306数据库或更改正式存档。
- 保持版本v0.9.0、现有表结构、接口地址与前端玩法。原始233个素材文件SHA256一致；63个前端和SQL结构/迁移文件与接入前代码备份逐字节一致。

## 实际构建与回归

实际执行 `mvn clean package`，设置 MYSQL_TEST_URL 指向隔离库：

**BUILD SUCCESS；50项Java测试，0失败、0错误、0跳过。**

- 48项既有测试全部通过；其中数据库/HTTP集成测试已改用真实MyBatis业务服务，覆盖注册登录/重复用户名、HTTP制杯与交付、旧JSON兼容、账户与分店隔离、老街持续经营、山谷库存、容量升级、重复日结、每日补给、摇奖并发和事件持久化。
- 新增两项MyBatis事务测试：多Mapper写入中途失败的原子回滚；外层营业回滚后，独立事件兜底仍保留且不会再次请求AI。
- 五组前端回归通过：language-welcome.mjs、valley.mjs、operation-retries.mjs、robot-ai.mjs、repair-regressions.mjs。
- 正式业务Java不存在JdbcTemplate查询、原生Connection/PreparedStatement或内嵌SQL。SQL由4组Mapper接口及XML执行。测试用JDBC独立断言数据库结果，避免把Mapper返回值本身当作保存成功证据。

## 最终WAR实际运行

使用最终清理后的ROOT.war在独立Tomcat启动：

1. Spring容器、Mapper扫描及SQL映射初始化成功；`/cafe`返回HTTP 200，页面版本v0.9.0。
2. 旧隔离账户robot_ui_1004正常登录，通过世界地图进入已解锁山谷。进入前数据库与页面均显示1218金币，山谷第4天PREPARING；没有重置账户或重新初始化进度。
3. 原第4天“好心情日”与小费×1.15恢复正常，进入后仍为准备阶段，未错误扣除营业时间。
4. R面板读取咖啡机0/8、等级1/5，原料量与容量保持。仅查看，没有进行购买或升级消费。
5. 浏览器未捕获阻止运行的JavaScript错误。截图保存于本轮证据包。

本轮浏览器主要验收迁移后的旧账号和进度读取，没有重新逐单人工跑完所有饮品与动画。订单和写入流程由真实MySQL的HTTP/服务集成测试回归；历史视觉、S下楼、分部件机器人和双窗口实测见原VERIFICATION_V0.9.md。

## 交付检查

- 完整工程根目录直接包含pom.xml、src、README.md；交付包不含target、.idea、缓存、数据库、测试存档、QA辅助页面或真实密码。
- 分发WAR与构建WAR仅app.properties数据库密码默认值不同；分发文件使用MYSQL_PASSWORD环境变量。本机原配置保持。
- MyBatis依赖随WAR打包；Mapper XML随类路径资源打包。IDEA仍按README配置JDK21、Tomcat10.1与上下文/。
- 已有V0.9不需要新迁移SQL；备份原库后更新WAR并完整重启。若从V0.8升级，仍需原V0.9增量迁移。

## 保留的边界

- 数据库仍为MySQL；命名锁和upsert使用MySQL语法，未验证其他数据库。
- 本轮没有配置真实DeepSeek Key；AI失败、非法返回及兜底持久化通过模拟服务与真实MySQL验证。
- 原有游戏范围限制不变：机器人只制作美式/拿铁，不自动搬运；其他扩展分店仍处于开发阶段；图片内中文不替换。
- 本轮没有性能压测，优化结论限于减少重复查询与逐项写入的SQL调用次数。
