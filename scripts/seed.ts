import { db } from "../src/db/index";
import { categories, feedbacks, posts, settings, submissions } from "../src/db/schema";
import { DEFAULT_SETTINGS } from "../src/lib/settings";

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

async function main() {
  const now = Date.now();
  const at = (offsetMs: number) => new Date(now + offsetMs);

  // 清空后重建（仅用于开发/演示环境）
  await db.delete(feedbacks);
  await db.delete(submissions);
  await db.delete(posts);
  await db.delete(categories);
  await db.delete(settings);

  await db.insert(settings).values(
    Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value })),
  );

  const cats = await db
    .insert(categories)
    .values([
      { slug: "ecommerce", name: "电商", sortOrder: 1 },
      { slug: "mobile", name: "话费流量", sortOrder: 2 },
      { slug: "travel", name: "出行", sortOrder: 3 },
      { slug: "game", name: "游戏福利", sortOrder: 4 },
      { slug: "bank", name: "银行", sortOrder: 5 },
      { slug: "food", name: "餐饮", sortOrder: 6 },
      { slug: "other", name: "其他", sortOrder: 7 },
      { slug: "ai", name: "AI 福利", sortOrder: 8 },
      { slug: "domain", name: "域名与主机", sortOrder: 9 },
    ])
    .returning({ id: categories.id, slug: categories.slug });

  const id = (slug: string) => {
    const c = cats.find((x) => x.slug === slug);
    if (!c) throw new Error(`missing category ${slug}`);
    return c.id;
  };

  await db.insert(posts).values([
    {
      title: "淘宝「百亿补贴」冬日专场：iPhone 17 直降 1200 元，以旧换新再补 800 元",
      summary:
        "叠加国家补贴后 256GB 到手 5299 元，比官网便宜约 1200 元；需先在 App「百亿补贴」专区领券。",
      content:
        "怎么薅\n1. 打开淘宝 App，进入「百亿补贴」频道，领取 1200 元直降券\n2. 选择 iPhone 17 256GB，下单时自动抵扣\n3. 如有旧机，可在结算页叠加「以旧换新」再补 800 元\n\n注意事项\n· 每人限购 1 台，券当日有效\n· 以旧换新补贴需旧机估价满 500 元\n· 活动链接指向淘宝官方活动页",
      url: "https://example.com/taobao-baiyi-iphone17",
      categoryId: id("ecommerce"),
      source: "official",
      isFeatured: true,
      publishedAt: at(-1 * HOUR),
      expiresAt: at(8 * HOUR),
    },
    {
      title: "掌上生活 App 新用户首充 50 元话费立减 10 元，三网通用",
      summary: "新用户首充 50 元话费实付 40 元，移动/联通/电信均可，到账一般 5 分钟内。",
      content:
        "怎么薅\n1. 下载并登录掌上生活 App\n2. 进入「生活 → 手机充值」，选择 50 元档位\n3. 新用户首充自动立减 10 元\n\n注意事项\n· 仅限首次充值的用户\n· 每个手机号限 1 次\n· 到账时间以运营商为准",
      url: "https://example.com/cmb-life-recharge",
      categoryId: id("mobile"),
      source: "community",
      isFeatured: true,
      publishedAt: at(-2 * HOUR),
      expiresAt: at(2 * DAY + 6 * HOUR),
    },
    {
      title: "招商银行「周三羊毛日」：手机充值满 100 减 5 元，信用卡还款随机立减最高 99 元",
      content:
        "怎么薅\n1. 打开招商银行 App → 生活 → 充值中心\n2. 选择手机号，充值 100 元\n3. 支付时自动立减 5 元\n\n注意事项\n· 每月限 1 次；仅限借记卡支付\n· 随机立减金额以支付页面为准",
      url: "https://example.com/cmb-wednesday",
      categoryId: id("bank"),
      source: "official",
      publishedAt: at(-45 * 60 * 1000),
      expiresAt: at(6 * HOUR),
    },
    {
      title: "《原神》前瞻直播兑换码 3 枚，各含 60 原石，今晚 24:00 前有效",
      content:
        "怎么薅\n1. 打开游戏 → 设置 → 账户 → 兑换码\n2. 依次输入三个兑换码\n3. 奖励发放至游戏内邮箱\n\n注意事项\n· 每个账号每个兑换码限用 1 次\n· 过期无法补领",
      url: "https://example.com/genshin-codes",
      categoryId: id("game"),
      source: "community",
      publishedAt: at(-90 * 60 * 1000),
      expiresAt: at(13 * HOUR),
    },
    {
      title: "滴滴「周中打车券」：满 20 减 6 元，每日 10:00 开抢，今日还剩 1.3 万张",
      content:
        "怎么薅\n1. 打开滴滴出行 App 或小程序\n2. 进入「优惠 → 领券中心」\n3. 领取周中打车券，当日有效\n\n注意事项\n· 仅限工作日 10:00–17:00 使用\n· 每天限量，先到先得",
      url: "https://example.com/didi-weekday",
      categoryId: id("travel"),
      source: "official",
      publishedAt: at(-150 * 60 * 1000),
      expiresAt: at(4 * HOUR),
    },
    {
      title: "京东秒杀「午场」：日用品 5 折起，满 199 减 30 券现在可领，12:00 开抢",
      content:
        "怎么薅\n1. 打开京东 App → 秒杀频道\n2. 先领「满 199 减 30」券\n3. 12:00 准时开抢午场商品\n\n注意事项\n· 券数量有限，领完即止\n· 秒杀商品不参与价保",
      url: "https://example.com/jd-miaosha",
      categoryId: id("ecommerce"),
      source: "official",
      publishedAt: at(-3 * HOUR),
      expiresAt: at(50 * 60 * 1000),
    },
    {
      title: "麦当劳「8.8 会员日」：会员任意消费免费领麦辣鸡腿堡，今天最后一天",
      content:
        "怎么薅\n1. 打开麦当劳 App / 小程序\n2. 进入会员日专区领取免费汉堡券\n3. 任意消费后随单核销\n\n注意事项\n· 仅限会员，需任意消费\n· 每个账号限领 1 次",
      url: "https://example.com/mcd-memberday",
      categoryId: id("food"),
      source: "official",
      validity: "oneshot",
      publishedAt: at(-4 * HOUR),
      expiresAt: null,
    },
    {
      title: "拼多多「百亿补贴」iPhone 17 Pro 12 期免息，到手 7199 元起",
      content:
        "怎么薅\n1. 打开拼多多 App → 百亿补贴\n2. 搜索 iPhone 17 Pro\n3. 选择 12 期免息下单\n\n注意事项\n· 活动已于今日 10:00 结束\n· 本条目保留作存档",
      url: "https://example.com/pdd-iphone17pro",
      categoryId: id("ecommerce"),
      source: "official",
      publishedAt: at(-5 * HOUR),
      expiresAt: at(-1 * HOUR),
    },
    {
      title: "《王者荣耀》每日一键领取：50 钻石 + 188 金币，公众号菜单栏领取",
      content:
        "怎么薅\n1. 关注游戏官方公众号\n2. 点击菜单栏「每日福利」\n3. 绑定角色后一键领取\n\n注意事项\n· 每日限领 1 次\n· 活动已结束",
      url: "https://example.com/wzry-daily",
      categoryId: id("game"),
      source: "community",
      validity: "oneshot",
      publishedAt: at(-26 * HOUR),
      expiresAt: null,
      endedAt: at(-20 * HOUR),
    },
    {
      title: "12306 会员积分兑换：10000 积分起兑 20 元购票优惠券，每月限量",
      content:
        "怎么薅\n1. 打开铁路 12306 App → 铁路会员 → 积分兑换\n2. 选择 20 元购票优惠券\n3. 用 10000 积分兑换，购票时自动抵扣\n\n注意事项\n· 每月限量，兑完即止\n· 优惠券有效期 30 天",
      url: "https://example.com/12306-points",
      categoryId: id("travel"),
      source: "official",
      validity: "longterm",
      publishedAt: at(-26 * HOUR),
      expiresAt: null,
    },
    {
      title: "网易云音乐「黑胶 VIP」7 天体验卡，限新用户，活动页领取",
      content: "怎么薅\n1. 打开活动页\n2. 登录后领取 7 天体验卡\n\n注意事项\n· 仅限新用户\n· 该活动已下线，保留作存档",
      url: "https://example.com/netease-vip",
      categoryId: id("other"),
      source: "official",
      validity: "oneshot",
      isDisabled: true,
      publishedAt: at(-28 * HOUR),
      expiresAt: null,
    },
  ]);

  await db.insert(posts).values([
    {
      title: "DeepSeek 开放平台新用户赠 500 万 tokens，注册即到账",
      summary: "新注册即送 500 万 tokens，足够个人开发者用上几周；国内手机号可直接注册。",
      content:
        "怎么薅\n1. 打开 DeepSeek 开放平台官网注册账号\n2. 完成手机号验证\n3. 进入「用量」页面确认赠金到账\n\n注意事项\n· 赠金有有效期，过期作废\n· 仅限新注册用户\n· 赠金用完后按量计费，注意设置用量上限",
      url: "https://example.com/deepseek-credits",
      categoryId: id("ai"),
      source: "official",
      validity: "timed",
      vendor: "DeepSeek",
      offerType: "free_credit",
      region: "cn",
      requirements: null,
      value: "500 万 tokens",
      code: null,
      riskNote: "赠金用完后会按量计费，建议在控制台设置用量上限。",
      tags: "免费额度,API,国内可用",
      stockStatus: "available",
      trustLevel: "official",
      hasReferral: false,
      publishedAt: at(-30 * 60 * 1000),
      expiresAt: at(7 * DAY),
      verifiedAt: at(-30 * 60 * 1000),
    },
    {
      title: "Google Gemini 学生认证免费领 12 个月 AI Pro，需海外支付方式验证",
      summary: "在校学生认证通过后免费 12 个月，含 Gemini 高级模型与 2TB 云存储。",
      content:
        "怎么薅\n1. 打开 Gemini 学生优惠活动页\n2. 使用学校邮箱或学生证完成认证\n3. 绑定支持的海外支付方式完成验证\n\n注意事项\n· 仅限在校学生，需海外支付方式\n· 12 个月后会自动续费，记得提前取消\n· 地区限制以活动页说明为准",
      url: "https://example.com/gemini-student",
      categoryId: id("ai"),
      source: "official",
      validity: "timed",
      vendor: "Gemini",
      offerType: "student",
      region: "overseas",
      requirements: "student,card",
      value: "12 个月免费",
      code: null,
      riskNote: "需绑定海外支付方式；到期会自动续费，记得提前取消订阅。",
      tags: "学生,免费额度,海外",
      stockStatus: "available",
      trustLevel: "tested",
      hasReferral: false,
      publishedAt: at(-2 * HOUR),
      expiresAt: at(30 * DAY),
      verifiedAt: at(-2 * HOUR),
    },
    {
      title: "OpenAI API 新账号 $5 赠金，通过邀请链接注册额外再送 $5",
      summary: "新账号注册即得 $5 API 赠金，通过邀请链接注册双方各得 $5。",
      content:
        "怎么薅\n1. 打开活动页注册 OpenAI 账号\n2. 完成邮箱与手机验证\n3. 在 Billing 页面确认赠金到账\n\n注意事项\n· 需绑定信用卡，可能有小额预授权\n· 多账号注册可能触发风控封号\n· 本链接含邀请码，注册后双方各得 $5",
      url: "https://example.com/openai-credits?ref=demo",
      categoryId: id("ai"),
      source: "community",
      validity: "timed",
      vendor: "OpenAI",
      offerType: "referral",
      region: "overseas",
      requirements: "card,invite",
      value: "$5 赠金",
      code: null,
      riskNote: "需绑定信用卡；多账号注册可能被封号；链接含邀请码。",
      tags: "免费额度,API,邀请,海外",
      stockStatus: "low",
      trustLevel: "community",
      hasReferral: true,
      publishedAt: at(-4 * HOUR),
      expiresAt: at(3 * DAY),
      verifiedAt: at(-4 * HOUR),
    },
    {
      title: "通义千问 Qwen 多款模型 API 限时免费调用，国内手机号即可注册",
      summary: "Qwen 系列多款模型限时免费调用，额度用完可继续申请。",
      content:
        "怎么薅\n1. 打开阿里云百炼平台注册并实名\n2. 在模型广场选择标注「限免」的 Qwen 模型\n3. 创建 API Key 即可调用\n\n注意事项\n· 需完成实名认证\n· 限免模型与额度以控制台为准",
      url: "https://example.com/qwen-free",
      categoryId: id("ai"),
      source: "official",
      validity: "longterm",
      vendor: "通义千问",
      offerType: "free_model",
      region: "cn",
      requirements: "realname",
      value: "限免模型",
      code: null,
      riskNote: "需完成实名认证；限免范围可能随时调整。",
      tags: "限免,API,国内可用",
      stockStatus: "available",
      trustLevel: "official",
      hasReferral: false,
      publishedAt: at(-26 * HOUR),
      expiresAt: null,
      verifiedAt: at(-26 * HOUR),
    },
  ]);

  await db.insert(posts).values([
    {
      title: "GitHub Student Pack 免费领 .me 域名 1 年，续费需原价",
      summary: "学生认证通过后可在 Namecheap 免费注册 .me 域名 1 年，含免费隐私保护。",
      content:
        "怎么薅\n1. 在 GitHub Student Developer Pack 页面完成学生认证\n2. 进入 Namecheap 学生优惠页\n3. 领取免费 .me 域名，按提示完成注册\n\n注意事项\n· 仅限在校学生，需学校邮箱或学生证\n· 首年免费，续费按原价（约 ¥69/年）\n· 到期前记得决定是否续费，避免被回收",
      url: "https://example.com/github-student-domain",
      categoryId: id("domain"),
      source: "official",
      validity: "longterm",
      vendor: "GitHub Student Pack",
      offerType: "student",
      region: "global",
      requirements: "student,card",
      value: ".me 首年免费",
      code: null,
      riskNote: "首年免费但续费较贵；需学生认证；领取时可能需要绑定支付方式。",
      tags: "学生,顶级域名,首年免费",
      stockStatus: "available",
      trustLevel: "tested",
      hasReferral: false,
      suffix: ".me",
      renewalPrice: "首年免费，续费约 ¥69/年",
      publishedAt: at(-50 * 60 * 1000),
      expiresAt: null,
      verifiedAt: at(-50 * 60 * 1000),
    },
    {
      title: "is-a.dev 免费子域名：提交 GitHub PR 即可获得 xxx.is-a.dev",
      summary: "开源项目免费子域名，通过 GitHub PR 申请，支持 CNAME / A 记录解析。",
      content:
        "怎么薅\n1. Fork is-a.dev 仓库\n2. 在 domains 目录按模板新增 JSON 文件\n3. 提交 PR，等待维护者合并后即可配置 DNS\n\n注意事项\n· 需 GitHub 账号，按 PR 模板提交\n· 子域名需用于个人站点或项目，长期不活跃可能被回收\n· 免费，无续费费用",
      url: "https://example.com/is-a-dev",
      categoryId: id("domain"),
      source: "official",
      validity: "longterm",
      vendor: "is-a.dev",
      offerType: "free_subdomain",
      region: "global",
      requirements: "github",
      value: "免费子域名",
      code: null,
      riskNote: "需 GitHub 账号并提交 PR；长期不活跃可能被回收。",
      tags: "免费子域名,需GitHub,长期免费",
      stockStatus: "available",
      trustLevel: "official",
      hasReferral: false,
      suffix: "子域名 (.is-a.dev)",
      renewalPrice: "免费，无续费",
      publishedAt: at(-3 * HOUR),
      expiresAt: null,
      verifiedAt: at(-3 * HOUR),
    },
    {
      title: ".tech 域名首年免费（原价 ¥199），需绑卡自动续费",
      summary: "新用户注册 .tech 域名首年免费，第二年按原价续费，记得提前取消自动续费。",
      content:
        "怎么薅\n1. 打开活动页搜索想要的 .tech 域名\n2. 结算时使用首年免费优惠\n3. 绑定支付方式完成注册\n\n注意事项\n· 仅限新用户，首年免费\n· 第二年自动按原价续费，需提前取消或转出\n· 需绑定信用卡或支付方式",
      url: "https://example.com/tech-free-year",
      categoryId: id("domain"),
      source: "community",
      validity: "timed",
      vendor: "Namecheap",
      offerType: "free_first_year",
      region: "overseas",
      requirements: "card",
      value: ".tech 首年免费",
      code: "TECHFREE",
      riskNote: "首年免费但会自动续费，续费价格较高；需绑定支付方式。",
      tags: "首年免费,顶级域名,需绑卡",
      stockStatus: "low",
      trustLevel: "community",
      hasReferral: false,
      suffix: ".tech",
      renewalPrice: "首年免费，续费约 ¥199/年",
      publishedAt: at(-6 * HOUR),
      expiresAt: at(5 * DAY),
      verifiedAt: at(-6 * HOUR),
    },
  ]);

  await db.insert(submissions).values([
    {
      title: "农业银行 App 缴费满 50 减 8 元，水电燃气都可用",
      content:
        "在农行 App「生活缴费」里交水电燃气，满 50 自动减 8 元，每月 1 次，好像到月底结束。",
      url: "https://example.com/abc-payment",
      categoryId: id("bank"),
      nickname: "阿花",
      contact: "",
      ip: "203.0.113.10",
      userAgent: "seed",
      status: "pending",
      createdAt: at(-20 * 60 * 1000),
    },
    {
      title: "瑞幸咖啡新用户 9.9 元任选一杯，需下载 App 注册",
      content: "朋友说新用户注册后首杯 9.9，不确定是不是所有门店都参加。",
      url: "https://example.com/luckin-newuser",
      categoryId: id("food"),
      nickname: "匿名网友",
      contact: "",
      ip: "203.0.113.11",
      userAgent: "seed",
      status: "pending",
      createdAt: at(-50 * 60 * 1000),
    },
    {
      title: "Kimi 开放平台新用户送 15 元体验金，注册即到账",
      content: "注册 Kimi 开放平台就送 15 元体验金，国内手机号就行，好像一个月内有效。",
      url: "https://example.com/kimi-credits",
      categoryId: id("ai"),
      nickname: "AI 爱好者",
      contact: "",
      validity: "timed",
      vendor: "Kimi",
      offerType: "free_credit",
      region: "cn",
      requirements: null,
      value: "15 元体验金",
      code: null,
      riskNote: null,
      tags: "免费额度,API,国内可用",
      hasReferral: false,
      ip: "203.0.113.13",
      userAgent: "seed",
      status: "pending",
      createdAt: at(-15 * 60 * 1000),
    },
    {
      title: "js.org 免费子域名 xxx.js.org，需 GitHub PR 申请",
      content: "给个人项目申请 xxx.js.org 子域名，免费长期，通过 GitHub PR 提交，需要项目有实际内容。",
      url: "https://example.com/js-org",
      categoryId: id("domain"),
      nickname: "前端小张",
      contact: "",
      validity: "longterm",
      vendor: "js.org",
      offerType: "free_subdomain",
      region: "global",
      requirements: "github",
      value: "免费子域名",
      code: null,
      riskNote: "需 GitHub 账号并提交 PR；项目需有实际内容。",
      tags: "免费子域名,需GitHub,长期免费",
      hasReferral: false,
      suffix: "子域名 (.js.org)",
      renewalPrice: "免费，无续费",
      ip: "203.0.113.14",
      userAgent: "seed",
      status: "pending",
      createdAt: at(-10 * 60 * 1000),
    },
    {
      title: "中国移动 App 签到 7 天送 2GB 流量包",
      content: "移动 App 首页签到，连续 7 天可以领 2GB 日包，仅限部分省份。",
      url: "https://example.com/cmcc-signin",
      categoryId: id("mobile"),
      nickname: "老李",
      contact: "138****0000",
      ip: "203.0.113.12",
      userAgent: "seed",
      status: "pending",
      createdAt: at(-2 * HOUR),
    },
  ]);

  console.log("seed done:", cats.length, "categories");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
