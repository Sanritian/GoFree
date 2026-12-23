/** 羊毛信息相关的功能性状态与通用工具（厂商 / 类型 / 地区 / 门槛均为自由文本） */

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

/** 把逗号 / 换行分隔的文本解析为列表 */
export function parseList(raw: string | null | undefined, max = 10): string[] {
  if (!raw) return [];
  return raw
    .split(/[,，\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);
}

export function parseTags(raw: string | null | undefined): string[] {
  return parseList(raw, 10);
}

export function joinTags(list: string[]): string | null {
  const clean = [...new Set(list.map((s) => s.trim()).filter(Boolean))].slice(0, 10);
  return clean.length > 0 ? clean.join(",") : null;
}

/** 门槛：自由文本列表（如「需绑卡」「需学生认证」） */
export function parseRequirements(raw: string | null | undefined): string[] {
  return parseList(raw, 8);
}

export function labelOf<T extends Record<string, string>>(
  map: T,
  key: string | null | undefined,
): string {
  if (!key) return "";
  return (map as Record<string, string>)[key] ?? key;
}
