import { getSettings, parseList } from "./settings";

/** 代码内置黑名单（兜底），后台「站点设置」里可再追加域名与关键词 */
export const BLOCKED_HOSTS: string[] = [];

export function isBlockedHost(url: string, extraHosts: string[] = []): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return [...BLOCKED_HOSTS, ...extraHosts].some((b) => {
      const clean = b.toLowerCase().trim();
      return clean !== "" && (host === clean || host.endsWith(`.${clean}`));
    });
  } catch {
    return true;
  }
}

export function isBlockedUrl(url: string): boolean {
  return isBlockedHost(url);
}

/** 检查标题/正文是否包含屏蔽关键词 */
export function containsBlockedKeyword(text: string, keywords: string[]): string | null {
  const lower = text.toLowerCase();
  for (const kw of keywords) {
    const k = kw.trim().toLowerCase();
    if (k && lower.includes(k)) return kw.trim();
  }
  return null;
}

/** 读取后台配置的黑名单（域名 + 关键词） */
export async function getBlocklist(): Promise<{ hosts: string[]; keywords: string[] }> {
  try {
    const s = await getSettings();
    return {
      hosts: parseList(s.blockedDomains),
      keywords: parseList(s.blockedKeywords),
    };
  } catch {
    return { hosts: [], keywords: [] };
  }
}
