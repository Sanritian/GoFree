import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "gofree_admin";
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;

function secret(): string {
  return process.env.AUTH_SECRET ?? "dev-only-insecure-secret-change-me";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(username: string, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: now + SESSION_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(
  token: string | undefined,
  now = Date.now(),
): { username: string } | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      u?: string;
      exp?: number;
    };
    if (!data.u || typeof data.exp !== "number" || data.exp < now) return null;
    return { username: data.u };
  } catch {
    return null;
  }
}

export function checkCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME ?? "admin";
  const expectedPass = process.env.ADMIN_PASSWORD ?? "";
  if (!expectedPass) return false;
  const a = Buffer.from(`${username}\u0000${password}`);
  const b = Buffer.from(`${expectedUser}\u0000${expectedPass}`);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function getSession(): Promise<{ username: string } | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** 后台页面/action 入口调用：未登录跳转登录页 */
export async function requireSession(): Promise<{ username: string }> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}
