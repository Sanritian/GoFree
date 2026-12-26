import { and, asc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";

export const USERNAME_MIN = 2;
export const USERNAME_MAX = 32;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const USERNAME_RE = /^[^\s\u0000-\u001f\u007f]{2,32}$/u;

export type PublicAdmin = {
  id: number;
  username: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AdminAuthResult = {
  id: number;
  username: string;
  sessionVersion: number;
};

type OpResult<T = Record<string, never>> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export function validateUsername(username: string): string | null {
  if (!USERNAME_RE.test(username)) {
    return `用户名需为 ${USERNAME_MIN}–${USERNAME_MAX} 个字符，且不能包含空白或控制字符`;
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `密码至少 ${PASSWORD_MIN} 位`;
  if (password.length > PASSWORD_MAX) return `密码不能超过 ${PASSWORD_MAX} 位`;
  return null;
}

/** 旧版部署兼容：仅当 ADMIN_USERNAME 和 ADMIN_PASSWORD 都非空时视为引导管理员 */
function envAdminCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME ?? "").trim();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!username || !password) return null;
  return { username, password };
}

export async function hasAnyAdmin(): Promise<boolean> {
  const rows = await db.select({ id: admins.id }).from(admins).limit(1);
  return rows.length > 0;
}

/**
 * 环境变量引导管理员：只在 admins 表为空时写入，且用单条
 * INSERT ... SELECT ... WHERE NOT EXISTS 保证并发下最多只有一个请求成功。
 * 数据库已有管理员时不做任何事（环境变量不会覆盖库内账号/密码）。
 */
export async function ensureAdminBootstrapped(): Promise<boolean> {
  if (await hasAnyAdmin()) return true;
  const env = envAdminCredentials();
  if (!env) return false;
  const passwordHash = await hashPassword(env.password);
  try {
    const result = await db.run(sql`
      INSERT INTO admins (username, password_hash)
      SELECT ${env.username}, ${passwordHash}
      WHERE NOT EXISTS (SELECT 1 FROM admins)
    `);
    if (result.rowsAffected > 0) return true;
  } catch (err) {
    // 并发请求可能已经完成了引导；确认已有管理员则视为成功，否则继续抛出
    if (await hasAnyAdmin()) return true;
    throw err;
  }
  return hasAnyAdmin();
}

/** 未初始化（既无库内管理员，也未配置环境变量引导管理员）时返回 true */
export async function isSetupRequired(): Promise<boolean> {
  return !(await ensureAdminBootstrapped());
}

let dummyHashPromise: Promise<string> | null = null;
function dummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword("gofree-dummy-password-for-timing");
  }
  return dummyHashPromise;
}

export async function authenticateAdmin(
  rawUsername: string,
  password: string,
): Promise<AdminAuthResult | null> {
  const username = rawUsername.trim();
  if (!username || !password) return null;
  // 升级后的首次登录请求：如配置了 ADMIN_* 则先完成哈希入库
  if (!(await ensureAdminBootstrapped())) return null;

  const [row] = await db
    .select({
      id: admins.id,
      username: admins.username,
      passwordHash: admins.passwordHash,
      sessionVersion: admins.sessionVersion,
    })
    .from(admins)
    .where(eq(admins.username, username))
    .limit(1);

  if (!row) {
    // 用户名不存在时也执行一次 scrypt，避免通过响应时间枚举用户名
    await verifyPassword(password, await dummyHash());
    return null;
  }
  const ok = await verifyPassword(password, row.passwordHash);
  if (!ok) return null;
  return {
    id: row.id,
    username: row.username,
    sessionVersion: row.sessionVersion,
  };
}

/**
 * 创建第一个管理员（首次设置页面调用）。
 * 已存在管理员、或环境变量配置了引导管理员时拒绝；插入条件与并发保护同 bootstrap。
 */
export async function createFirstAdmin(
  username: string,
  password: string,
): Promise<OpResult<{ id: number; username: string }>> {
  if (await ensureAdminBootstrapped()) {
    return { ok: false, error: "站点已完成初始化，请直接登录" };
  }
  const invalid = validateUsername(username) ?? validatePassword(password);
  if (invalid) return { ok: false, error: invalid };

  const passwordHash = await hashPassword(password);
  try {
    const result = await db.run(sql`
      INSERT INTO admins (username, password_hash)
      SELECT ${username}, ${passwordHash}
      WHERE NOT EXISTS (SELECT 1 FROM admins)
    `);
    if (result.rowsAffected === 0) {
      return { ok: false, error: "站点已完成初始化，请直接登录" };
    }
  } catch (err) {
    if (await hasAnyAdmin()) {
      return { ok: false, error: "站点已完成初始化，请直接登录" };
    }
    throw err;
  }
  const [row] = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.username, username))
    .limit(1);
  if (!row) return { ok: false, error: "创建管理员失败，请重试" };
  return { ok: true, id: row.id, username };
}

export async function listAdmins(): Promise<PublicAdmin[]> {
  return db
    .select({
      id: admins.id,
      username: admins.username,
      createdAt: admins.createdAt,
      updatedAt: admins.updatedAt,
    })
    .from(admins)
    .orderBy(asc(admins.id));
}

export async function createAdminAccount(
  username: string,
  password: string,
): Promise<OpResult<{ id: number; username: string }>> {
  const invalid = validateUsername(username) ?? validatePassword(password);
  if (invalid) return { ok: false, error: invalid };

  const existing = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.username, username))
    .limit(1);
  if (existing.length > 0) return { ok: false, error: "用户名已存在" };

  const passwordHash = await hashPassword(password);
  try {
    const [row] = await db
      .insert(admins)
      .values({ username, passwordHash })
      .returning({ id: admins.id });
    return { ok: true, id: row.id, username };
  } catch (err) {
    const dup = await db
      .select({ id: admins.id })
      .from(admins)
      .where(eq(admins.username, username))
      .limit(1);
    if (dup.length > 0) return { ok: false, error: "用户名已存在" };
    throw err;
  }
}

export async function renameAdminAccount(
  id: number,
  username: string,
): Promise<OpResult<{ username: string }>> {
  const invalid = validateUsername(username);
  if (invalid) return { ok: false, error: invalid };

  const clash = await db
    .select({ id: admins.id })
    .from(admins)
    .where(and(eq(admins.username, username), ne(admins.id, id)))
    .limit(1);
  if (clash.length > 0) return { ok: false, error: "用户名已存在" };

  try {
    const [row] = await db
      .update(admins)
      .set({ username, updatedAt: new Date() })
      .where(eq(admins.id, id))
      .returning({ username: admins.username });
    if (!row) return { ok: false, error: "管理员不存在" };
    return { ok: true, username: row.username };
  } catch (err) {
    const dup = await db
      .select({ id: admins.id })
      .from(admins)
      .where(eq(admins.username, username))
      .limit(1);
    if (dup.length > 0 && dup[0].id !== id) {
      return { ok: false, error: "用户名已存在" };
    }
    throw err;
  }
}

export async function verifyAdminPassword(
  id: number,
  password: string,
): Promise<boolean> {
  const [row] = await db
    .select({ passwordHash: admins.passwordHash })
    .from(admins)
    .where(eq(admins.id, id))
    .limit(1);
  if (!row) {
    await verifyPassword(password, await dummyHash());
    return false;
  }
  return verifyPassword(password, row.passwordHash);
}

/** 修改/重置密码：递增 sessionVersion，使该账号旧会话立即失效 */
export async function setAdminPassword(
  id: number,
  newPassword: string,
): Promise<OpResult<{ username: string; sessionVersion: number }>> {
  const invalid = validatePassword(newPassword);
  if (invalid) return { ok: false, error: invalid };

  const passwordHash = await hashPassword(newPassword);
  const [row] = await db
    .update(admins)
    .set({
      passwordHash,
      sessionVersion: sql`${admins.sessionVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(admins.id, id))
    .returning({
      username: admins.username,
      sessionVersion: admins.sessionVersion,
    });
  if (!row) return { ok: false, error: "管理员不存在" };
  return { ok: true, username: row.username, sessionVersion: row.sessionVersion };
}

/** 删除管理员：单条 SQL 原子保证至少保留一个管理员 */
export async function deleteAdminAccount(
  id: number,
): Promise<OpResult<{ username: string }>> {
  const [target] = await db
    .select({ id: admins.id, username: admins.username })
    .from(admins)
    .where(eq(admins.id, id))
    .limit(1);
  if (!target) return { ok: false, error: "管理员不存在" };

  const result = await db.run(sql`
    DELETE FROM admins
    WHERE id = ${id} AND (SELECT COUNT(*) FROM admins) > 1
  `);
  if (result.rowsAffected > 0) return { ok: true, username: target.username };

  const [still] = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.id, id))
    .limit(1);
  if (!still) return { ok: false, error: "管理员不存在" };
  return { ok: false, error: "至少保留一个管理员" };
}
