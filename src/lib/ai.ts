/** AI 大模型羊毛相关枚举与展示文案 */

/** 厂商 / 平台建议项（输入框的 datalist，可自由填写） */
export const VENDORS = [
  // AI 大模型
  "OpenAI",
  "Claude",
  "Gemini",
  "DeepSeek",
  "通义千问",
  "Kimi",
  "智谱",
  "豆包",
  "文心一言",
  "Cursor",
  "GitHub Copilot",
  // 域名 / 主机
  "Namecheap",
  "Cloudflare",
  "Porkbun",
  "阿里云",
  "腾讯云",
  "eu.org",
  "js.org",
  "is-a.dev",
  "GitHub Student Pack",
  "其他",
] as const;

export const OFFER_TYPES = {
  free_credit: "免费额度 / 赠金",
  free_model: "限免模型",
  free_first_year: "首年免费",
  free_subdomain: "免费子域名",
  free_longterm: "长期免费",
  discount: "订阅折扣",
  student: "学生认证",
  trial: "新用户试用",
  referral: "邀请返利",
  code: "兑换码 / 优惠码",
  other: "其他",
} as const;
export type OfferType = keyof typeof OFFER_TYPES;

export const REGIONS = {
  cn: "国内可用",
  global: "全球可用",
  overseas: "仅海外 / 需海外支付",
} as const;
export type Region = keyof typeof REGIONS;

export const REQUIREMENTS = {
  card: "需绑卡",
  student: "需学生认证",
  realname: "需实名",
  invite: "需邀请",
  client: "需特定客户端",
  github: "需 GitHub 账号 / PR",
  icp: "需备案",
} as const;
export type Requirement = keyof typeof REQUIREMENTS;

export const STOCK_STATUS = {
  available: "有货",
  low: "库存紧张",
  gone: "已抢光",
} as const;
export type StockStatus = keyof typeof STOCK_STATUS;

export const TRUST_LEVELS = {
  tested: "已实测",
  official: "官方公告",
  community: "网友转述",
} as const;
export type TrustLevel = keyof typeof TRUST_LEVELS;

export function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,，\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}

export function joinTags(list: string[]): string | null {
  const clean = [...new Set(list.map((s) => s.trim()).filter(Boolean))].slice(0, 10);
  return clean.length > 0 ? clean.join(",") : null;
}

export function parseRequirements(raw: string | null | undefined): Requirement[] {
  if (!raw) return [];
  return raw
    .split(/[,，]+/)
    .map((s) => s.trim())
    .filter((s): s is Requirement => s in REQUIREMENTS);
}

export function labelOf<T extends Record<string, string>>(
  map: T,
  key: string | null | undefined,
): string {
  if (!key) return "";
  return (map as Record<string, string>)[key] ?? "";
}
