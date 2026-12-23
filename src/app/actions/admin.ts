"use server";

import { eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, feedbacks, posts, settings, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { SETTING_KEYS } from "@/lib/settings";

type Validity = "timed" | "longterm" | "oneshot";

/** 把 datetime-local 值（按北京时间理解）转成 Date */
function parseLocalDateTime(value: string): Date | null {
  const v = value.trim();
  if (!v) return null;
  const d = new Date(`${v.length === 16 ? `${v}:00` : v}+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseValidity(value: unknown): Validity {
  return value === "longterm" || value === "oneshot" ? value : "timed";
}

/** 限时但没填截止时间 → 退化为长期有效；非限时类型不保留 expiresAt */
function normalizeSchedule(validity: Validity, expiresAt: Date | null) {
  if (validity === "timed") {
    return expiresAt
      ? { validity, expiresAt }
      : { validity: "longterm" as Validity, expiresAt: null };
  }
  return { validity, expiresAt: null };
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/history");
  revalidatePath("/admin/feedbacks");
  revalidatePath("/archive");
}

/** 批量通过 */
export async function approveSubmissions(ids: number[]): Promise<void> {
  await requireSession();
  for (const id of ids) {
    await approveSubmission(id);
  }
}

/** 批量驳回 */
export async function rejectSubmissions(ids: number[], note: string): Promise<void> {
  await requireSession();
  for (const id of ids) {
    await rejectSubmission(id, note);
  }
}

/** 审核历史：把已通过/已驳回的提交恢复为待审（已通过会同时删除生成的线报） */
export async function reopenSubmission(id: number): Promise<void> {
  await requireSession();
  const rows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, id))
    .limit(1);
  const sub = rows[0];
  if (!sub || sub.status === "pending") return;
  if (sub.status === "approved" && sub.postId) {
    await db.delete(posts).where(eq(posts.id, sub.postId));
  }
  await db
    .update(submissions)
    .set({ status: "pending", postId: null, reviewedAt: null, reviewerNote: null })
    .where(eq(submissions.id, id));
  revalidateAll();
}

/** 纠错反馈：标记已处理 / 恢复待处理 */
export async function setFeedbackHandled(id: number, handled: boolean): Promise<void> {
  await requireSession();
  await db
    .update(feedbacks)
    .set({ status: handled ? "handled" : "pending" })
    .where(eq(feedbacks.id, id));
  revalidateAll();
}

export async function deleteFeedback(id: number): Promise<void> {
  await requireSession();
  await db.delete(feedbacks).where(eq(feedbacks.id, id));
  revalidateAll();
}

/** 保存站点设置 */
export async function updateSettings(formData: FormData): Promise<void> {
  await requireSession();
  const values: Record<string, string> = {};
  for (const key of SETTING_KEYS) {
    const raw = formData.get(key);
    if (typeof raw === "string") values[key] = raw.trim();
  }
  for (const [key, value] of Object.entries(values)) {
    await db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } });
  }
  revalidateAll();
  redirect("/admin/settings?saved=1");
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readCategoryForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const sortOrderRaw = Number(formData.get("sortOrder"));
  const sortOrder = Number.isFinite(sortOrderRaw) ? Math.trunc(sortOrderRaw) : 0;
  if (!name || name.length > 20 || !SLUG_RE.test(slug) || slug.length > 30) {
    return null;
  }
  return { name, slug, sortOrder };
}

/** 新建分类 */
export async function createCategory(formData: FormData): Promise<void> {
  await requireSession();
  const data = readCategoryForm(formData);
  if (!data) return;
  const exists = await db
    .select({ id: categories.id })
    .from(categories)
    .where(or(eq(categories.slug, data.slug), eq(categories.name, data.name)))
    .limit(1);
  if (exists.length > 0) return;
  await db.insert(categories).values(data);
  revalidateAll();
}

/** 修改分类名称 / slug / 排序 */
export async function updateCategory(id: number, formData: FormData): Promise<void> {
  await requireSession();
  const data = readCategoryForm(formData);
  if (!data) return;
  const others = await db
    .select({ id: categories.id, slug: categories.slug, name: categories.name })
    .from(categories);
  const target = others.find((c) => c.id === id);
  if (!target) return;
  const clash = others.some(
    (c) => c.id !== id && (c.slug === data.slug || c.name === data.name),
  );
  if (clash) return;
  await db.update(categories).set(data).where(eq(categories.id, id));
  revalidateAll();
}

/** 删除分类：仍被线报或提交引用时不允许删除 */
export async function deleteCategory(id: number): Promise<void> {
  await requireSession();
  const [usedByPost, usedBySub] = await Promise.all([
    db.select({ id: posts.id }).from(posts).where(eq(posts.categoryId, id)).limit(1),
    db
      .select({ id: submissions.id })
      .from(submissions)
      .where(eq(submissions.categoryId, id))
      .limit(1),
  ]);
  if (usedByPost.length > 0 || usedBySub.length > 0) return;
  await db.delete(categories).where(eq(categories.id, id));
  revalidateAll();
}

function readPostForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const categoryId = Number(formData.get("categoryId"));
  const validity = parseValidity(formData.get("validity"));
  const expiresAt = parseLocalDateTime(String(formData.get("expiresAt") ?? ""));
  const isFeatured = formData.get("isFeatured") === "on";
  if (!title || !url || !Number.isInteger(categoryId)) return null;
  return {
    title,
    summary: summary || null,
    content: content || title,
    url,
    categoryId,
    ...normalizeSchedule(validity, expiresAt),
    isFeatured,
  };
}

/** 新建一条官方线报 */
export async function createPost(formData: FormData): Promise<void> {
  await requireSession();
  const data = readPostForm(formData);
  if (!data) return;
  const now = new Date();
  await db.insert(posts).values({
    ...data,
    source: "official",
    isDisabled: false,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  revalidateAll();
  redirect("/admin/posts");
}

/** 直接通过一条待审提交 */
export async function approveSubmission(id: number): Promise<void> {
  await requireSession();
  const rows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, id))
    .limit(1);
  const sub = rows[0];
  if (!sub || sub.status !== "pending") return;

  const now = new Date();
  const schedule = normalizeSchedule(parseValidity(sub.validity), null);
  const [post] = await db
    .insert(posts)
    .values({
      title: sub.title,
      summary: null,
      content: sub.content || sub.title,
      url: sub.url,
      categoryId: sub.categoryId,
      source: "community",
      ...schedule,
      isFeatured: false,
      isDisabled: false,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: posts.id });

  await db
    .update(submissions)
    .set({ status: "approved", postId: post.id, reviewedAt: now, reviewerNote: null })
    .where(eq(submissions.id, id));

  revalidateAll();
}

/** 拒绝一条待审提交 */
export async function rejectSubmission(id: number, note: string): Promise<void> {
  await requireSession();
  await db
    .update(submissions)
    .set({
      status: "rejected",
      reviewerNote: note.trim() || null,
      reviewedAt: new Date(),
    })
    .where(eq(submissions.id, id));
  revalidateAll();
}

/** 表单版驳回：从 FormData 读取驳回理由 */
export async function rejectSubmissionForm(id: number, formData: FormData): Promise<void> {
  await rejectSubmission(id, String(formData.get("note") ?? ""));
}

/** 编辑后通过：从表单读取字段，创建 post 并关联 submission */
export async function approveWithEdits(id: number, formData: FormData): Promise<void> {
  await requireSession();
  const rows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, id))
    .limit(1);
  const sub = rows[0];
  if (!sub || sub.status !== "pending") return;

  const data = readPostForm(formData);
  if (!data) return;

  const now = new Date();
  const [post] = await db
    .insert(posts)
    .values({
      ...data,
      source: "community",
      isDisabled: false,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: posts.id });

  await db
    .update(submissions)
    .set({ status: "approved", postId: post.id, reviewedAt: now, reviewerNote: null })
    .where(eq(submissions.id, id));

  revalidateAll();
  redirect("/admin");
}

/** 下线 / 恢复一条已发布线报（下线后前台不展示） */
export async function setPostDisabled(id: number, disabled: boolean): Promise<void> {
  await requireSession();
  await db
    .update(posts)
    .set({ isDisabled: disabled, updatedAt: new Date() })
    .where(eq(posts.id, id));
  revalidateAll();
}

/** 手动标记失效 / 恢复有效（一次性、长期线报结束时用；失效后仍保留存档） */
export async function setPostEnded(id: number, ended: boolean): Promise<void> {
  await requireSession();
  await db
    .update(posts)
    .set({ endedAt: ended ? new Date() : null, updatedAt: new Date() })
    .where(eq(posts.id, id));
  revalidateAll();
}

export async function deletePost(id: number): Promise<void> {
  await requireSession();
  await db.delete(posts).where(eq(posts.id, id));
  revalidateAll();
}

/** 编辑已发布线报 */
export async function updatePost(id: number, formData: FormData): Promise<void> {
  await requireSession();
  const data = readPostForm(formData);
  if (!data) return;

  await db
    .update(posts)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(posts.id, id));

  revalidateAll();
  redirect("/admin/posts");
}
