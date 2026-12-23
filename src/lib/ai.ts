/** 通用羊毛信息工具：厂商 / 优惠类型 / 额度 / 门槛 / 标签均为自由文本 */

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

/** 参与门槛：自由文本列表（如「需绑卡」「需学生认证」） */
export function parseRequirements(raw: string | null | undefined): string[] {
  return parseList(raw, 8);
}
