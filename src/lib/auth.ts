import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { ensureAdminBootstrapped } from "./admins";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
  type SessionTokenData,
} from "./session";

export { SESSION_COOKIE, createSessionToken, verifySessionToken };

export type AdminSession = { id: number; username: string };

/**
 * 校验签名后的会话 token 并回查数据库：
 * - 新 token 绑定管理员 id + sessionVersion，账号删除/改密后立即失效；
 * - 兼容升级前仅含用户名的旧 token（仅当账号仍存在且未改过密码时有效）。
 */
export async function resolveSessionToken(
  token: string | undefined,
): Promise<AdminSession | null> {
  const data: SessionTokenData | null = verifySessionToken(token);
  if (!data) return null;

  if (data.adminId !== undefined && data.version !== undefined) {
    const [row] = await db
      .select({
        id: admins.id,
        username: admins.username,
        sessionVersion: admins.sessionVersion,
      })
      .from(admins)
      .where(eq(admins.id, data.adminId))
      .limit(1);
    if (!row || row.sessionVersion !== data.version) return null;
    return { id: row.id, username: row.username };
  }

  const [row] = await db
    .select({
      id: admins.id,
      username: admins.username,
      sessionVersion: admins.sessionVersion,
    })
    .from(admins)
    .where(eq(admins.username, data.username))
    .limit(1);
  if (!row || row.sessionVersion !== 1) return null;
  return { id: row.id, username: row.username };
}

export async function getSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // 旧部署升级后首次访问：若配置了 ADMIN_* 先把引导管理员哈希入库
  await ensureAdminBootstrapped();
  return resolveSessionToken(token);
}

/** 后台页面/action 入口调用：未登录或账号已失效时跳转登录页 */
export async function requireSession(): Promise<AdminSession> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** 登录/改密后写入会话 cookie（保留 httpOnly / sameSite / secure 属性） */
export async function setSessionCookie(admin: {
  id: number;
  username: string;
  sessionVersion: number;
}): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(admin), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}
