/** 去掉尾部斜杠、统一小写 host，用于同链接去重 */
export function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = "";
    const path = u.pathname.replace(/\/+$/, "");
    return `${u.protocol}//${u.host.toLowerCase()}${path}${u.search}`;
  } catch {
    return raw.trim();
  }
}

/** 标题相似度（用于重复提示）：去掉空白和标点后比较包含关系 */
export function similarTitle(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[\s\p{P}\p{S}]+/gu, "");
  const x = norm(a);
  const y = norm(b);
  if (x.length < 6 || y.length < 6) return x === y && x.length > 0;
  return x === y || x.includes(y) || y.includes(x);
}
