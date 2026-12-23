/** 不允许提交的域名（含子域名），按需追加 */
export const BLOCKED_HOSTS: string[] = [
  // 例：'bit.ly', 't.cn'
];

export function isBlockedUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return BLOCKED_HOSTS.some((b) => host === b || host.endsWith(`.${b}`));
  } catch {
    return true;
  }
}
