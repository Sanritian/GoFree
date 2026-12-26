"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, setSessionCookie } from "@/lib/auth";
import {
  authenticateAdmin,
  createFirstAdmin,
  isSetupRequired,
  validatePassword,
  validateUsername,
} from "@/lib/admins";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";

function clientIp(h: Awaited<ReturnType<typeof headers>>): string {
  return (
    h.get("x-forwarded-for")?.split(",")[0] ??
    h.get("x-real-ip") ??
    "unknown"
  ).trim();
}

export type LoginState = { error?: string } | null;

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const h = await headers();
  const ip = clientIp(h);
  const rl = rateLimit(`login:${ip}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!rl.ok) {
    return { error: "尝试次数过多，请 15 分钟后再试" };
  }

  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const admin = await authenticateAdmin(username, password);
  if (!admin) {
    if (await isSetupRequired()) redirect("/setup");
    return { error: "用户名或密码不正确" };
  }
  await setSessionCookie(admin);
  redirect("/admin");
}

export type SetupState = { error?: string } | null;

/** 首次部署初始化：仅在无库内管理员且未配置 ADMIN_* 时允许创建第一个管理员 */
export async function setupAdmin(
  _prev: SetupState,
  formData: FormData,
): Promise<SetupState> {
  const h = await headers();
  const rl = rateLimit(`setup:${clientIp(h)}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.ok) {
    return { error: "尝试次数过多，请稍后再试" };
  }

  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!(await isSetupRequired())) {
    return { error: "站点已完成初始化，请直接登录" };
  }
  const invalid = validateUsername(username) ?? validatePassword(password);
  if (invalid) return { error: invalid };
  if (password !== confirmPassword) {
    return { error: "两次输入的密码不一致" };
  }

  const result = await createFirstAdmin(username, password);
  if (!result.ok) return { error: result.error };
  await logAudit("system", "setup_admin", "admin", result.id, result.username);
  redirect("/admin/login?setup=1");
}

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/admin/login");
}
