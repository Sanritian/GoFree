import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
} from "./session";

export { SESSION_COOKIE, createSessionToken, verifySessionToken };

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
