"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireSession, setSessionCookie, SESSION_COOKIE } from "@/lib/auth";
import {
  createAdminAccount,
  deleteAdminAccount,
  renameAdminAccount,
  setAdminPassword,
  validatePassword,
  validateUsername,
  verifyAdminPassword,
} from "@/lib/admins";
import { logAudit } from "@/lib/audit";

export type AccountActionState = { error?: string; success?: string } | null;

function revalidateAccounts() {
  revalidatePath("/admin/accounts");
  revalidatePath("/admin/records");
}

function readId(formData: FormData): number | null {
  const id = Number(formData.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function createAdmin(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const session = await requireSession();
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const invalid = validateUsername(username) ?? validatePassword(password);
  if (invalid) return { error: invalid };
  if (password !== confirmPassword) {
    return { error: "两次输入的密码不一致" };
  }

  const result = await createAdminAccount(username, password);
  if (!result.ok) return { error: result.error };
  await logAudit(session.username, "create_admin", "admin", result.id, result.username);
  revalidateAccounts();
  return { success: `已新增管理员「${result.username}」` };
}

export async function updateAdminUsername(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const session = await requireSession();
  const id = readId(formData);
  const username = String(formData.get("username") ?? "").trim();
  if (!id) return { error: "参数无效" };
  const invalid = validateUsername(username);
  if (invalid) return { error: invalid };

  const result = await renameAdminAccount(id, username);
  if (!result.ok) return { error: result.error };
  await logAudit(session.username, "update_admin_username", "admin", id, result.username);
  revalidateAccounts();
  return { success: "用户名已更新" };
}

export async function changeOwnPassword(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const session = await requireSession();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const invalid = validatePassword(newPassword);
  if (invalid) return { error: invalid };
  if (newPassword !== confirmPassword) {
    return { error: "两次输入的新密码不一致" };
  }
  if (!(await verifyAdminPassword(session.id, currentPassword))) {
    return { error: "当前密码不正确" };
  }

  const result = await setAdminPassword(session.id, newPassword);
  if (!result.ok) return { error: result.error };
  await setSessionCookie({
    id: session.id,
    username: result.username,
    sessionVersion: result.sessionVersion,
  });
  await logAudit(session.username, "change_admin_password", "admin", session.id);
  revalidateAccounts();
  return { success: "密码已修改，其他设备上的登录已失效" };
}

export async function resetAdminPassword(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const session = await requireSession();
  const id = readId(formData);
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!id) return { error: "参数无效" };
  if (id === session.id) {
    return { error: "修改当前账号密码需要填写当前密码" };
  }
  const invalid = validatePassword(newPassword);
  if (invalid) return { error: invalid };
  if (newPassword !== confirmPassword) {
    return { error: "两次输入的新密码不一致" };
  }

  const result = await setAdminPassword(id, newPassword);
  if (!result.ok) return { error: result.error };
  await logAudit(
    session.username,
    "reset_admin_password",
    "admin",
    id,
    result.username,
  );
  revalidateAccounts();
  return { success: `已重置「${result.username}」的密码，其现有登录会话已失效` };
}

export type DeleteAdminResult = { ok: boolean; error?: string };

export async function deleteAdmin(id: number): Promise<DeleteAdminResult> {
  const session = await requireSession();
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: "参数无效" };
  }
  const result = await deleteAdminAccount(id);
  if (!result.ok) return { ok: false, error: result.error };
  await logAudit(session.username, "delete_admin", "admin", id, result.username);
  if (id === session.id) {
    const store = await cookies();
    store.delete(SESSION_COOKIE);
  }
  revalidateAccounts();
  return { ok: true };
}
