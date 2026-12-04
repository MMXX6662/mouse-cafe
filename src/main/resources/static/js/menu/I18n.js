// Translate presentation only. IDs, recipes, asset paths and user input never change.
let locale = "zh-CN";
try {
    if (localStorage.getItem("mousecafe-language") === "en") locale = "en";
} catch {}
export const language = () => locale;
export function hasLanguagePreference() {
    try {
        return ["en", "zh-CN"].includes(localStorage.getItem("mousecafe-language"));
    } catch {
        return false;
    }
}
const dictionary = {
    自由准备: "Preparation",
    营业中: "Open",
    打烊清场: "Closing",
    每日结算: "Settlement",
    咖啡豆: "Coffee beans",
    水: "Water",
    焦糖糖浆: "Caramel syrup",
    香草糖浆: "Vanilla syrup",
    确认开业: "Open for business",
    升级容量: "Upgrade capacity",
    补货: "Refill",
    营业牌: "Business sign",
    进入准备阶段: "Enter preparation",
    安装到当前分店: "Install in this branch",
    请先腾出双手: "Free your hands first",
    "设备缺料，请先补货": "Out of ingredients. Refill first.",
    原料转移已保存: "Inventory transfer saved",

    "AI 调试": "AI debug",
    AI咖啡机器人助手: "AI Robot Barista Assistant",
    "能够自主分析订单和设备状态，协助制作与配送饮品的智能店员。员工容量为 0 的分店不可部署。":
        "Analyzes orders and equipment to assist with preparation and delivery. Requires at least one employee slot.",
    "那台机器人干活还顺手吧？": "How is the robot working out?",
    "最近到了一台挺机灵的小家伙。": "A clever little robot just arrived.",
    "它会自己找活干，就是价格可不便宜。": "It finds its own tasks, but it costs a fair bit.",
    "店开大以后，一个人总会忙不过来。": "A growing cafe needs an extra pair of hands.",
    "[E] 取回饮品": "[E] Collect drink",
    "正在加工，可以先去做别的事": "Processing. You can work on something else.",
    "先腾出双手，再取饮品": "Free your hands before collecting the drink.",
    杯中已添加该原料: "This ingredient is already in the cup.",
    "加工开始，完成后按 E 取回饮品": "Processing started. Press E to collect when ready.",
    焦糖糖浆: "Caramel syrup",
    香草糖浆: "Vanilla syrup",
    制冰机: "Ice maker",
    "替换基础咖啡机，萃取时间缩短至 2.2 秒。":
        "Replaces the basic machine. Extraction takes 2.2 seconds.",
    "替换低级咖啡机，两个机头可同时萃取两杯，每杯 1.6 秒，分别放杯与取杯。":
        "Replaces lower-tier machines. Two heads brew independently in 1.6 seconds per cup. Insert and collect each cup separately.",
    "[E] 放入空闲机头": "[E] Insert cup into an available head",
    "[E] 放入杯子加工": "[E] Insert cup to process",
    "替换基础热水机，加热水时间缩短至 0.8 秒。":
        "Replaces the basic dispenser. Hot water takes 0.8 seconds.",
    "替换基础牛奶机，加奶时间缩短至 1.3 秒。":
        "Replaces the basic milk machine. Milk takes 1.3 seconds.",

    返回地图选择分店: "Choose a café on the map",
    无法打开世界地图: "Could not open the world map",
    未知分店: "Unknown café",
    分店尚未解锁: "This café is locked",
    设备或员工数量超过分店容量: "Equipment or staff exceeds this café’s capacity",
    请先结算当前分店营业: "Settle the current café’s day first",
    "请先结束当前营业，再选择分店": "Finish the current day before choosing a café",
    开始游戏: "Start game",
    世界地图: "World map",
    老街起点: "Old Street",
    山谷小镇: "Valley Town",
    雪山驿站: "Snow Station",
    海港分店: "Harbor",
    海岛分店: "Island",
    欧洲旗舰店: "European Flagship",
    "最初的小店，一切从这里开始。": "The first little café, where it all begins.",
    "新的经营空间，等待你来开店。": "A new place to grow your café.",
    进入分店: "Enter café",
    未解锁: "Locked",
    已解锁: "Unlocked",
    可解锁: "Available to unlock",
    当前位置: "Current location",
    从这里开始: "Start here",
    解锁分店: "Unlock café",
    确认解锁分店: "Confirm unlock",
    确认解锁: "Unlock",
    解锁价格: "Unlock price",
    员工槽位: "Staff slots",
    咖啡机: "Coffee machines",
    奶泡机: "Milk frothers",
    特殊设备: "Special equipment",
    重温故事: "Replay story",
    返回世界地图: "World map",
    "选择分店，查看详情": "Select a café to see details",
    "开发阶段：暂用现有咖啡店场景，容量已独立配置。":
        "In development: uses the original interior with separate capacity limits.",
    开发阶段场景: "Development scene",
    结算并返回地图: "Save day and return to map",
    "结算本日营业并保存后返回地图。未完成订单将计为失败。":
        "Settle and save today before returning. Unfinished orders count as failed.",
    "创建成功后返回主菜单。": "Return to the main menu after registration.",
    "登录后返回主菜单。": "Return to the main menu after login.",

    鼠鼠咖啡厅: "Mouse Café",
    简体中文: "简体中文",
    "语言 / Language": "语言 / Language",
    登录: "Log in",
    创建用户: "Create account",
    商店: "Shop",
    设置: "Settings",
    退出登录: "Log out",
    未登录: "Guest",
    返回主菜单: "Main menu",
    返回首页: "Home",
    返回: "Back",
    继续游戏: "Continue",
    端着咖啡等待的鼠鼠: "Mouse holding a cup of coffee",
    用户名: "Username",
    确认密码: "Confirm password",
    密码: "Password",
    显示: "Show",
    隐藏: "Hide",
    显示密码: "Show password",
    隐藏密码: "Hide password",
    输入用户名: "Enter username",
    输入密码: "Enter password",
    "至少 8 个字符": "At least 8 characters",
    再次输入密码: "Repeat password",
    "创建成功后进入游戏。": "Enter the café after creating your account.",
    "登录后进入游戏。": "Log in to enter your café.",
    "已有账户？": "Already have an account?",
    "没有账户？": "New here?",
    去登录: "Log in",
    "本版暂不支持找回密码，请妥善记住你的密码。":
        "Password recovery is not available yet. Keep your password safe.",
    "用户名 3–24 个字母、数字、下划线或汉字，英文不区分大小写。":
        "Use 3–24 letters, numbers or underscores. Usernames are case-insensitive.",
    请填写用户名: "Enter a username",
    "请输入 3–24 个字母、数字、下划线或汉字": "Use 3–24 letters, numbers or underscores",
    请填写密码: "Enter a password",
    "密码至少 8 个字符，且不超过 72 个 UTF-8 字节":
        "Use at least 8 characters and at most 72 UTF-8 bytes",
    两次输入的密码不一致: "Passwords do not match",
    "用户名应为 3–24 个字母、数字、汉字或下划线": "Use 3–24 letters, numbers or underscores",
    "用户名已存在，英文不区分大小写": "This username is already taken (case-insensitive)",
    用户名或密码错误: "Incorrect username or password",
    两次密码不一致: "Passwords do not match",
    音效音量: "Sound volume",
    音乐音量: "Music volume",
    特效强度: "Effects",
    低: "Low",
    标准: "Standard",
    高: "High",
    切换全屏: "Toggle fullscreen",
    全屏不可用: "Fullscreen unavailable",
    "当前浏览器不支持全屏操作。": "This browser does not support fullscreen.",
    "当前暂无背景音乐素材，音乐音量会保留供后续使用。":
        "Background music is not available yet. Your volume setting will be saved.",
    作弊码: "Cheat code",
    输入作弊码: "Enter cheat code",
    兑换: "Redeem",
    作弊码无效: "Invalid cheat code",
    "已解锁全部皮肤、设备和配方。首次兑换赠送 10 张抽奖券。":
        "All skins, equipment and recipes unlocked. The first redemption includes 10 tickets.",
    皮肤收藏: "Skin collection",
    我的收藏: "My collection",
    已拥有: "Owned",
    未拥有: "Not owned",
    已装备: "Equipped",
    装备: "Equip",
    装备失败: "Could not equip",
    恢复初始造型: "Use default appearance",
    前往商店摇奖机: "Visit the lucky machine",
    返回商店: "Back to shop",
    初始造型: "Default appearance",
    焦糖学徒: "Caramel Apprentice",
    森野邮差: "Forest Courier",
    海盐水手: "Sea Salt Sailor",
    鎏金首席咖啡师: "Gilded Head Barista",
    星月魔法师: "Moonlight Mage",
    虹彩流光调饮师: "Rainbow Mixologist",
    普通: "Common",
    稀有: "Uncommon",
    罕见: "Rare",
    史诗: "Epic",
    绝佳: "Legendary",
    炫彩: "Rainbow",
    流动补给车: "Supply truck",
    流动商店: "Traveling shop",
    咖啡店: "Café",
    返回柜台: "Back to counter",
    设备升级: "Equipment",
    咖啡配方: "Recipes",
    特殊商品: "Special items",
    购买成功: "Purchase complete",
    购买: "Buy",
    已学习: "Learned",
    "需要先购买：": "Buy first: ",
    "需要：": "Requires: ",
    旧式升级咖啡机: "Upgraded coffee machine",
    双头高级咖啡机: "Double coffee machine",
    稳压热水机: "Steady hot-water machine",
    高速奶泡机: "Fast milk frother",
    糖浆机: "Syrup machine",
    小型制冰机: "Compact ice maker",
    配方工具箱: "Recipe toolkit",
    店铺招牌灯牌: "Café sign",
    "永久设备收藏；制作速度加成将在后续开放。":
        "Permanent equipment. Faster brewing is planned for a future update.",
    "永久设备收藏；双杯加工将在后续开放。":
        "Permanent equipment. Double brewing is planned for a future update.",
    "永久设备收藏；热水加速将在后续开放。":
        "Permanent equipment. Faster hot water is planned for a future update.",
    "永久设备收藏；奶泡加速将在后续开放。":
        "Permanent equipment. Faster frothing is planned for a future update.",
    "启用风味糖浆工作台，可购买焦糖与香草配方。":
        "Unlocks the syrup station and caramel/vanilla recipes for purchase.",
    "启用加冰工作台，可购买冰饮配方。": "Unlocks the ice station and iced recipes for purchase.",
    "永久工具收藏；预留高级配方条件，不直接赠送配方。":
        "Permanent toolkit reserved for advanced recipes. Recipes sold separately.",
    "永久装饰收藏；店铺装饰安装将在后续开放。":
        "Permanent decoration. Sign installation is planned for a future update.",
    "在商店右侧摇奖机使用，每次消耗一张。":
        "Use at the lucky machine on the right. One ticket per draw.",
    "皮肤、金币和摇奖券会保存在当前账户。": "Skins, coins and tickets are saved to your account.",
    "商品与余额会保存在当前账户。": "Purchases and balances are saved to your account.",
    幸运摇奖: "Lucky draw",
    开始摇奖: "Draw once",
    十连抽: "Draw ten",
    奖池详情: "Reward pool",
    固定中奖指针: "Fixed reward pointer",
    摇奖券: "Tickets",
    抽奖券奖励: "Ticket reward",
    金币奖励: "Coin reward",
    抽奖券: "Tickets",
    金币: "Coins",
    皮肤: "Skins",
    "皮肤 / 金币 / 抽奖券 · 单抽 1 张券，十连抽 10 张券 · 开始时入账":
        "Skins / Coins / Tickets · 1 ticket per draw, 10 for ten · Rewards saved at the start",
    "十连抽需要 10 张抽奖券": "You need 10 tickets to draw ten",
    "没有抽奖券，可以去老板那里购买。": "No tickets left. Buy some from the shopkeeper.",
    没有抽奖券: "No tickets left",
    奖池加载失败: "Could not load rewards",
    "登录后可以摇奖。": "Log in to use the lucky machine.",
    已加入当前账户余额: "Added to your account balance",
    收下: "Collect",
    "获得：": "Received: ",
    获得: "Received ",
    收入收藏: "Add to collection",
    关闭: "Close",
    " · 已加入收藏": " · Added to collection",
    " · 重复皮肤，已转换 ": " · Duplicate converted to ",
    "。可点击重试，不会重复扣券。": ". Retry safely; tickets will not be charged again.",
    十连抽结果: "Ten-draw results",
    "全部奖励已保存到当前账户。": "All rewards have been saved to your account.",
    查看本轮结果: "View results",
    正在揭晓: "Revealing",
    "重复皮肤，已转换 ": "Duplicate converted to ",
    "。重复皮肤按普通/稀有/罕见/史诗/绝佳/炫彩转换 ":
        ". Duplicate skins convert to coins by rarity (Common/Uncommon/Rare/Epic/Legendary/Rainbow): ",
    " 金币。无免费赠券。": " coins. No free tickets from ordinary draws.",
    "看看今天的新货？": "Want to see today’s stock?",
    "[E] 使用摇奖机": "[E] Use lucky machine",
    "[E] 与老板交谈": "[E] Talk to shopkeeper",
    正在加载游戏: "Loading café",
    "首次加载角色素材需要一点时间。": "Loading character art for the first time may take a moment.",
    正在加载商店: "Loading shop",
    "正在准备咖啡店…": "Preparing the café…",
    重新加载: "Reload",
    跳过剧情: "Skip story",
    单击继续: "Click to continue",
    背景故事: "Opening story",
    开场漫画: "Opening comic",
    今日收入: "Today’s income",
    "当前金币：": "Balance: ",
    窗口订单: "Window orders",
    当前订单: "Current orders",
    暂停: "Pause",
    结束营业: "End day",
    "手中：": "Holding: ",
    空手: "Empty hands",
    "A / D 跑动　 SPACE 跳跃　 E 交互": "A / D Move　 SPACE Jump　 E Interact",
    "[S] 下楼": "[S] Go downstairs",
    "A / D 移动　 E 交互": "A / D Move　 E Interact",
    "横版咖啡工坊，A D 移动，Space 跳跃，E 交互":
        "Café platform game. A D move, Space jump, E interact",
    "商店场景，A D 移动，E 交互": "Shop. A D move, E interact",
    "请使用支持 Canvas 的浏览器。": "Use a browser that supports Canvas.",
    "请启用 JavaScript。": "Please enable JavaScript.",
    鼠鼠打烊了: "The café is closed",
    今日营业结算: "Daily summary",
    重试结算: "Retry save",
    下一天营业: "Start next day",
    "正在结算…": "Saving daily summary…",
    "今日收入：": "Today’s income: ",
    "完成：": "Completed: ",
    "失败：": "Failed: ",
    "满意度：": "Satisfaction: ",
    已暂停: "Paused",
    继续营业: "Resume",
    开始营业: "Open café",
    今日经营事件: "Today’s event",
    智能经营事件: "Smart business event",
    本日使用本地经营安排: "Today’s event uses local rules",
    "按本地经营规则安排。": "Selected using local business rules.",
    忙碌时段: "Busy hour",
    悠闲午后: "Leisurely afternoon",
    好心情日: "Good mood day",
    美式热潮: "Americano rush",
    拿铁热潮: "Latte rush",
    焦糖风味日: "Caramel day",
    冰饮日: "Iced drinks day",
    "今天路过咖啡店的客人似乎比平时多。": "More customers are passing the café today.",
    "今天的客人似乎都不太赶时间。": "Today’s customers have more time to spare.",
    "今天满意的客人似乎格外大方。": "Happy customers are feeling generous today.",
    "今天的美式订单可能会更多。": "Expect more Americano orders today.",
    "今天的拿铁订单可能会更多。": "Expect more latte orders today.",
    "今天的焦糖拿铁订单可能会更多。": "Expect more caramel latte orders today.",
    "今天已解锁的冰饮订单可能会更多。": "Expect more orders for your unlocked iced drinks.",
    "服务窗口 · E 接单 / 交付": "Window · E Accept / Serve",
    "↑ 跳向窗口": "↑ Jump to window",
    服务窗口: "Service window",
    杯架: "Cup rack",
    咖啡机: "Coffee machine",
    热水机: "Hot water",
    牛奶机: "Milk station",
    垃圾桶: "Bin",
    加焦糖糖浆: "Add caramel syrup",
    加香草糖浆: "Add vanilla syrup",
    加冰块: "Add ice",
    冰焦糖拿铁: "Iced caramel latte",
    冰香草拿铁: "Iced vanilla latte",
    焦糖拿铁: "Caramel latte",
    香草拿铁: "Vanilla latte",
    冰美式: "Iced Americano",
    冰拿铁: "Iced latte",
    美式: "Americano",
    拿铁: "Latte",
    浓缩咖啡: "Espresso",
    热水杯: "Cup of hot water",
    牛奶杯: "Cup of milk",
    空杯: "Empty cup",
    未知饮品: "Unknown drink",
    "1 份浓缩": "1 espresso shot",
    浓缩: "Espresso",
    热水: "Hot water",
    牛奶: "Milk",
    焦糖糖浆: "Caramel syrup",
    香草糖浆: "Vanilla syrup",
    冰块: "Ice",
    "混合饮品（配方错误）": "Mixed drink (wrong recipe)",
    "（多余糖浆）": " (extra syrup)",
    配方错误: "Wrong recipe",
    "正在确认订单…": "Checking order…",
    "[E] 交付饮品": "[E] Serve drink",
    请先空手接单: "Accept the order with empty hands first",
    暂无可交付订单: "No accepted orders to serve",
    "[E] 接单": "[E] Accept order",
    手里已有杯子: "You already have a cup",
    "[E] 拿杯子": "[E] Take cup",
    "[E] 取回浓缩咖啡": "[E] Collect espresso",
    "咖啡机正在萃取… 可以先去做别的事": "Brewing… You can do something else.",
    "[E] 放入杯子 · 萃取 3 秒": "[E] Insert cup · Brew for 3 seconds",
    加热水: "Add hot water",
    加牛奶: "Add milk",
    丢弃手中杯子: "Discard held cup",
    "拿到空杯，去右上方咖啡机": "Cup ready. Go to the coffee machine at the upper right.",
    "取回浓缩咖啡，添加热水或牛奶": "Espresso collected. Add hot water or milk.",
    "先腾出双手，再取咖啡": "Free your hands before collecting coffee.",
    先到杯架拿一个空杯: "Take an empty cup from the rack first.",
    "杯中已经有浓缩，只支持一份": "This cup already has its one espresso shot.",
    "萃取开始！可以离开，3 秒后回来取": "Brewing! You may leave; collect it after 3 seconds.",
    "正在萃取，你可以先去拿下一只杯子": "Still brewing. You can pick up another cup.",
    需要手持杯子: "Hold a cup first.",
    "现在手中：": "Now holding: ",
    "杯中已有糖浆；风味不符请丢弃后重做":
        "Syrup already added. Discard and remake if the flavor is wrong.",
    "已丢弃杯子，重新来一杯": "Cup discarded. Start a new drink.",
    "已接单：": "Order accepted: ",
    "订单已接好，去制作咖啡吧": "Order accepted. Time to make the coffee.",
    顾客还在路上: "Customers are on their way.",
    "未接单：请先空手接单；可以把杯子放进咖啡机或丢弃后接单":
        "Accept with empty hands first. Put your cup in the machine or discard it.",
    "订单已超时，暂无可交付订单": "Order expired. No accepted orders to serve.",
    "完美订单！ +": "Perfect order! +",
    下次再来: "See you next time",
    "顾客已超时，杯子仍在手中": "Order expired. You still have your drink.",
    这不是我要的咖啡: "That is not my coffee.",
    "顾客拒收：配方不符，杯子已保留，可到垃圾桶重做":
        "Wrong recipe. Keep the cup or discard it to start over.",
    "等太久啦…": "The wait is too long…",
    "顾客耐心耗尽，订单取消": "Customer ran out of patience. Order canceled.",
    "顾客正在走向窗口…": "Customers are approaching the window…",
    "待接单 · 空手按 E": "Awaiting order · Press E with empty hands",
    制作中: "In progress",
    "已超时／正在离开": "Expired / Leaving",
    "∞ 首单 · 无限耐心": "∞ First order · Unlimited patience",
    " 秒 · 从订单出现开始计时": " sec · Timed from order appearance",
    "A / D 移动，Space 跳跃，到窗口空手按 E 接单":
        "A / D move, Space jump. Press E at the window with empty hands to accept.",
    请先登录: "Please log in",
    "可返回首页登录或创建用户，登录后可摇奖和装备皮肤。":
        "Log in or create an account from the main menu to draw and equip skins.",
    连接失败: "Connection failed",
    无法返回: "Could not return",
    无法进入游戏: "Could not enter café",
    无法进入商店: "Could not enter shop",
    商店连接失败: "Could not connect to shop",
    退出失败: "Could not log out",
    "连接超时，请重试": "Connection timed out. Please retry.",
    "请求失败，请重试": "Request failed. Please retry.",
    "余额更新失败，请重新进入商店查询": "Could not update balance. Reopen the shop to check.",
    金币不足: "Not enough coins",
    尚未拥有该皮肤: "You do not own this skin",
    请求编号无效: "Invalid request ID",
    请求编号已用于其他商品: "Request ID belongs to another purchase",
    商品不存在: "Item not found",
    已经拥有该商品: "You already own this item",
    需要先购买前置设备: "Buy the required equipment first",
    请求编号已用于单次摇奖: "Request ID belongs to a single draw",
    请求编号已用于十连抽: "Request ID belongs to a ten-draw batch",
    "会话校验失败，请刷新页面": "Session check failed. Refresh the page.",
    "数据库暂时不可用，请检查 MySQL 配置后重试":
        "Database unavailable. Check MySQL settings and retry.",
    "营业会话已失效，请重新进入游戏": "Your game session expired. Re-enter the café.",
    "游戏已在另一个页面打开，请关闭该页面，或等待15秒再进入":
        "Your café is open in another tab. Close it or wait 15 seconds.",
    当前营业已暂停: "The café is paused",
    订单已超时或不存在: "Order expired or not found",
    "未接单，请先空手接单": "Accept the order with empty hands first",
    "今日已结算，请重新营业": "Day already settled. Start the next day.",
    请先处理当前订单: "Complete a current order first",
    下一位顾客即将到达: "The next customer will arrive soon",
    订单已完成或不存在: "Order completed or not found",
    经营数据读取失败: "Could not read game data",
    "今日事件保存失败，请重试": "Could not save today’s event. Please retry.",
    "事件正在准备，请重试": "Preparing the event. Please retry.",
    "，请刷新重试。": ". Refresh and retry.",
    "。请重试。": ". Please retry.",
    "结算失败：": "Could not save: ",
    "下一天准备失败：": "Could not prepare the next day: ",
    "正在启动鼠鼠咖啡厅… 若长时间无响应，请确认服务与网络连接后刷新。":
        "Starting Mouse Café… If this takes too long, check the server and refresh.",
    "游戏启动失败：": "Could not start the game: ",
    "。请确认服务已启动，然后刷新页面重试。": ". Check that the server is running, then refresh.",
};
const tokens = Object.keys(dictionary).sort((a, b) => b.length - a.length);
const tokenPattern = new RegExp(
    tokens.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g",
);
export function t(value) {
    const text = String(value ?? "");
    if (locale !== "en") return text;
    if (/^正在加工 · /.test(text))
        return text.replace("正在加工 · ", "Processing · ").replace(" 秒", " s");
    if (/^\[E\] (萃取|加热水|加牛奶) · /.test(text))
        return text
            .replace("萃取", "Extract")
            .replace("加热水", "Add hot water")
            .replace("加牛奶", "Add milk")
            .replace(" 秒", " s");
    if (dictionary[text]) return dictionary[text];
    return text
        .replace(/第\s*(\d+)\s*天/g, "Day $1")
        .replace(/背景故事 · 分镜 (\d+)/g, "Story · Panel $1")
        .replace(/窗口 (\d+)/g, "Window $1")
        .replace(/正在加载素材 (\d+) \/ (\d+)/g, "Loading art $1 / $2")
        .replace(/继续 · (\d+) \/ (\d+)/g, "Continue · $1 / $2")
        .replace(/店主 · /g, "Owner · ")
        .replace(/(\d+) 单/g, "$1 orders")
        .replace(tokenPattern, (match) => dictionary[match]);
}
const texts = new WeakMap(),
    attributes = new WeakMap();
let observer;
const ignored = (el) => el?.closest("script,style,textarea,[data-no-i18n]");
function textNode(node) {
    if (ignored(node.parentElement)) return;
    const current = node.nodeValue,
        old = texts.get(node),
        source = old && old.output === current ? old.source : current,
        output = t(source);
    texts.set(node, { source, output });
    if (current !== output) node.nodeValue = output;
}
function element(el) {
    if (ignored(el)) return;
    for (const name of ["placeholder", "aria-label", "title", "alt"])
        if (el.hasAttribute(name)) {
            const cache = attributes.get(el) || {},
                current = el.getAttribute(name),
                old = cache[name];
            const source = old && old.output === current ? old.source : current,
                output = t(source);
            cache[name] = { source, output };
            attributes.set(el, cache);
            if (output !== current) el.setAttribute(name, output);
        }
}
export function translateTree(root = document.body) {
    if (root.nodeType === 3) {
        textNode(root);
        return;
    }
    if (root.nodeType !== 1) return;
    element(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.nodeType === 3) textNode(node);
        else element(node);
    }
}
export function setLanguage(value) {
    locale = value === "en" ? "en" : "zh-CN";
    try {
        localStorage.setItem("mousecafe-language", locale);
    } catch {}
    document.documentElement.lang = locale;
    translateTree();
    document.dispatchEvent(new CustomEvent("languagechange"));
}
export function initLanguage() {
    document.documentElement.lang = locale;
    translateTree();
    observer = new MutationObserver((records) => {
        observer.disconnect();
        for (const r of records) {
            if (r.type === "childList") r.addedNodes.forEach(translateTree);
            else if (r.type === "characterData") textNode(r.target);
            else element(r.target);
        }
        observe();
    });
    observe();
}
function observe() {
    observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["placeholder", "aria-label", "title", "alt"],
    });
}
