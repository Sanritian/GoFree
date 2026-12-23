"use server";

import { and, eq, isNotNull, lt, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, feedbacks, posts, settings, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { SETTING_KEYS } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { notifyNewSubmission } from "@/lib/notify";
import { joinTags, parseList, STOCK_STATUS } from "@/lib/ai";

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
  revalidatePath("/archive");
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/history");
  revalidatePath("/admin/feedbacks");
  revalidatePath("/admin/logs");
  revalidatePath("/admin/stats");
  revalidatePath("/admin/settings");
}

function readPostForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const categoryId = Number(formData.get("categoryId"));
  const validity = parseValidity(formData.get("validity"));
  const expiresAt = parseLocalDateTime(String(formData.get("expiresAt") ?? ""));
  const scheduledAt = parseLocalDateTime(String(formData.get("publishedAt") ?? ""));
  const isFeatured = formData.get("isFeatured") === "on";
  const isDraft = formData.get("isDraft") === "on";
  if (!title || !url || !Number.isInteger(categoryId)) return null;

  const vendor = String(formData.get("vendor") ?? "").trim().slice(0, 40) || null;
  const offerType = String(formData.get("offerType") ?? "").trim().slice(0, 30) || null;
  const region = String(formData.get("region") ?? "").trim().slice(0, 20) || null;
  const requirementsRaw = parseList(
    formData
      .getAll("requirements")
      .map((v) => String(v))
      .join(","),
    8,
  ).map((s) => s.slice(0, 20));
  const value = String(formData.get("value") ?? "").trim().slice(0, 60) || null;
  const code = String(formData.get("code") ?? "").trim().slice(0, 120) || null;
  const riskNote = String(formData.get("riskNote") ?? "").trim().slice(0, 300) || null;
  const tags = joinTags(
    String(formData.get("tags") ?? "")
      .split(/[,，\n]+/)
      .map((s) => s.trim()),
  );
  const stockRaw = String(formData.get("stockStatus") ?? "available");
  const stockStatus = stockRaw in STOCK_STATUS ? stockRaw : "available";
  const trustRaw = String(formData.get("trustLevel") ?? "").trim();
  const trustLevel = ["tested", "official", "community"].includes(trustRaw) ? trustRaw : null;
  const hasReferral = formData.get("hasReferral") === "on";
  const suffix = String(formData.get("suffix") ?? "").trim().slice(0, 30) || null;
  const renewalPrice = String(formData.get("renewalPrice") ?? "").trim().slice(0, 80) || null;

  return {
    title,
    summary: summary || null,
    content: content || title,
    url,
    categoryId,
    ...normalizeSchedule(validity, expiresAt),
    isFeatured,
    isDraft,
    scheduledAt,
    vendor,
    offerType,
    region,
    requirements: requirementsRaw.length > 0 ? requirementsRaw.join(",") : null,
    value,
    code,
    riskNote,
    tags,
    stockStatus,
    trustLevel,
    hasReferral,
    suffix,
    renewalPrice,
  };
}

/* ------------------------------ 线报 ------------------------------ */

/** 新建一条官方线报（支持草稿 / 定时上线） */
export async function createPost(formData: FormData): Promise<void> {
  const session = await requireSession();
  const data = readPostForm(formData);
  if (!data) return;
  const now = new Date();
  const { scheduledAt, ...rest } = data;
  const publishedAt =
    scheduledAt && scheduledAt.getTime() > now.getTime() ? scheduledAt : now;
  const [row] = await db
    .insert(posts)
    .values({
      ...rest,
      source: "official",
      isDisabled: false,
      publishedAt,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: posts.id });
  await logAudit(
    session.username,
    data.isDraft ? "create_draft" : "create_post",
    "post",
    row.id,
    `${data.title}${scheduledAt && scheduledAt > now ? `（定时 ${scheduledAt.toISOString()}）` : ""}`,
  );
  revalidateAll();
  redirect("/admin/posts");
}

/** 编辑已发布线报 */
export async function updatePost(id: number, formData: FormData): Promise<void> {
  const session = await requireSession();
  const data = readPostForm(formData);
  if (!data) return;
  const { scheduledAt, ...rest } = data;
  const patch: Record<string, unknown> = {
    ...rest,
    verifiedAt: new Date(),
    updatedAt: new Date(),
  };
  if (scheduledAt) patch.publishedAt = scheduledAt;
  await db.update(posts).set(patch).where(eq(posts.id, id));
  await logAudit(session.username, "update_post", "post", id, data.title);
  revalidateAll();
  redirect("/admin/posts");
}

/** 确认线报仍有效：刷新最后核验时间 */
export async function confirmPostValid(id: number): Promise<void> {
  const session = await requireSession();
  await db
    .update(posts)
    .set({ verifiedAt: new Date(), updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, "confirm_valid", "post", id);
  revalidateAll();
}

/** 设置库存状态：available | low | gone */
export async function setPostStock(id: number, status: string): Promise<void> {
  const session = await requireSession();
  if (!(status in STOCK_STATUS)) return;
  await db
    .update(posts)
    .set({ stockStatus: status, updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, "set_stock", "post", id, status);
  revalidateAll();
}

/** 草稿 / 定时线报立即上线 */
export async function publishPostNow(id: number): Promise<void> {
  const session = await requireSession();
  await db
    .update(posts)
    .set({ isDraft: false, publishedAt: new Date(), updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, "publish_post", "post", id);
  revalidateAll();
}

/** 下线 / 恢复一条已发布线报（下线后前台不展示） */
export async function setPostDisabled(id: number, disabled: boolean): Promise<void> {
  const session = await requireSession();
  await db
    .update(posts)
    .set({ isDisabled: disabled, updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, disabled ? "disable_post" : "enable_post", "post", id);
  revalidateAll();
}

/** 手动标记失效 / 恢复有效（一次性、长期线报结束时用；失效后仍保留存档） */
export async function setPostEnded(id: number, ended: boolean): Promise<void> {
  const session = await requireSession();
  await db
    .update(posts)
    .set({ endedAt: ended ? new Date() : null, updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, ended ? "end_post" : "reopen_post", "post", id);
  revalidateAll();
}

/** 删除线报：软删除进入回收站 */
export async function deletePost(id: number): Promise<void> {
  const session = await requireSession();
  await db
    .update(posts)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, "trash_post", "post", id);
  revalidateAll();
}

/** 从回收站恢复 */
export async function restorePost(id: number): Promise<void> {
  const session = await requireSession();
  await db
    .update(posts)
    .set({ deletedAt: null, updatedAt: new Date() })
    .where(eq(posts.id, id));
  await logAudit(session.username, "restore_post", "post", id);
  revalidateAll();
}

/** 彻底删除（不可恢复） */
export async function purgePost(id: number): Promise<void> {
  const session = await requireSession();
  await db.delete(posts).where(eq(posts.id, id));
  await logAudit(session.username, "purge_post", "post", id);
  revalidateAll();
}

/** 清空回收站 */
export async function emptyTrash(): Promise<void> {
  const session = await requireSession();
  await db.delete(posts).where(isNotNull(posts.deletedAt));
  await logAudit(session.username, "empty_trash", "post", null);
  revalidateAll();
}

/** 清理回收站中超过 30 天的线报 */
export async function purgeOldTrash(): Promise<void> {
  const session = await requireSession();
  const cutoff = new Date(Date.now() - 30 * 86400000);
  await db.delete(posts).where(and(isNotNull(posts.deletedAt), lt(posts.deletedAt, cutoff)));
  await logAudit(session.username, "purge_old_trash", "post", null);
  revalidateAll();
}

/** 发送测试通知，验证 webhook / Telegram 配置 */
export async function sendTestNotification(): Promise<void> {
  const session = await requireSession();
  await notifyNewSubmission(
    `【测试通知】${session.username} 于 ${new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })} 在后台发送了测试通知，收到即表示配置成功。`,
  );
  await logAudit(session.username, "test_notify", "settings", null);
}

/* ------------------------------ 批量操作 ------------------------------ */

export async function batchSetPostDisabled(ids: number[], disabled: boolean): Promise<void> {
  const session = await requireSession();
  for (const id of ids) {
    await db
      .update(posts)
      .set({ isDisabled: disabled, updatedAt: new Date() })
      .where(eq(posts.id, id));
  }
  await logAudit(session.username, disabled ? "batch_disable" : "batch_enable", "post", null, `ids=${ids.join(",")}`);
  revalidateAll();
}

export async function batchSetPostEnded(ids: number[], ended: boolean): Promise<void> {
  const session = await requireSession();
  for (const id of ids) {
    await db
      .update(posts)
      .set({ endedAt: ended ? new Date() : null, updatedAt: new Date() })
      .where(eq(posts.id, id));
  }
  await logAudit(session.username, ended ? "batch_end" : "batch_reopen", "post", null, `ids=${ids.join(",")}`);
  revalidateAll();
}

export async function batchDeletePosts(ids: number[]): Promise<void> {
  const session = await requireSession();
  for (const id of ids) {
    await db
      .update(posts)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(posts.id, id));
  }
  await logAudit(session.username, "batch_trash", "post", null, `ids=${ids.join(",")}`);
  revalidateAll();
}

export async function batchPublishPosts(ids: number[]): Promise<void> {
  const session = await requireSession();
  for (const id of ids) {
    await db
      .update(posts)
      .set({ isDraft: false, publishedAt: new Date(), updatedAt: new Date() })
      .where(eq(posts.id, id));
  }
  await logAudit(session.username, "batch_publish", "post", null, `ids=${ids.join(",")}`);
  revalidateAll();
}

export async function batchSetPostCategory(ids: number[], categoryId: number): Promise<void> {
  const session = await requireSession();
  if (!Number.isInteger(categoryId)) return;
  for (const id of ids) {
    await db
      .update(posts)
      .set({ categoryId, updatedAt: new Date() })
      .where(eq(posts.id, id));
  }
  await logAudit(session.username, "batch_category", "post", null, `ids=${ids.join(",")} category=${categoryId}`);
  revalidateAll();
}

/* ------------------------------ 待审提交 ------------------------------ */

/** 直接通过一条待审提交 */
export async function approveSubmission(id: number): Promise<void> {
  const session = await requireSession();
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
      vendor: sub.vendor,
      offerType: sub.offerType,
      region: sub.region,
      requirements: sub.requirements,
      value: sub.value,
      code: sub.code,
      riskNote: sub.riskNote,
      tags: sub.tags,
      hasReferral: sub.hasReferral,
      suffix: sub.suffix,
      renewalPrice: sub.renewalPrice,
      isFeatured: false,
      isDisabled: false,
      isDraft: false,
      publishedAt: now,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: posts.id });

  await db
    .update(submissions)
    .set({ status: "approved", postId: post.id, reviewedAt: now, reviewerNote: null })
    .where(eq(submissions.id, id));
  await logAudit(session.username, "approve_submission", "submission", id, `post=${post.id} ${sub.title}`);

  revalidateAll();
}

/** 拒绝一条待审提交 */
export async function rejectSubmission(id: number, note: string): Promise<void> {
  const session = await requireSession();
  await db
    .update(submissions)
    .set({
      status: "rejected",
      reviewerNote: note.trim() || null,
      reviewedAt: new Date(),
    })
    .where(eq(submissions.id, id));
  await logAudit(session.username, "reject_submission", "submission", id, note);
  revalidateAll();
}

/** 表单版驳回：从 FormData 读取驳回理由 */
export async function rejectSubmissionForm(id: number, formData: FormData): Promise<void> {
  await rejectSubmission(id, String(formData.get("note") ?? ""));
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

/** 编辑后通过：从表单读取字段，创建 post 并关联 submission */
export async function approveWithEdits(id: number, formData: FormData): Promise<void> {
  const session = await requireSession();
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
  const { scheduledAt, ...rest } = data;
  const [post] = await db
    .insert(posts)
    .values({
      ...rest,
      source: "community",
      isDisabled: false,
      publishedAt: scheduledAt && scheduledAt > now ? scheduledAt : now,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: posts.id });

  await db
    .update(submissions)
    .set({ status: "approved", postId: post.id, reviewedAt: now, reviewerNote: null })
    .where(eq(submissions.id, id));
  await logAudit(session.username, "approve_with_edits", "submission", id, `post=${post.id} ${data.title}`);

  revalidateAll();
  redirect("/admin");
}

/** 审核历史：把已通过/已驳回的提交恢复为待审（已通过会同时把生成的线报移入回收站） */
export async function reopenSubmission(id: number): Promise<void> {
  const session = await requireSession();
  const rows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.id, id))
    .limit(1);
  const sub = rows[0];
  if (!sub || sub.status === "pending") return;
  if (sub.status === "approved" && sub.postId) {
    await db
      .update(posts)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(posts.id, sub.postId));
  }
  await db
    .update(submissions)
    .set({ status: "pending", postId: null, reviewedAt: null, reviewerNote: null })
    .where(eq(submissions.id, id));
  await logAudit(session.username, "reopen_submission", "submission", id);
  revalidateAll();
}

/* ------------------------------ 纠错反馈 ------------------------------ */

export async function setFeedbackHandled(id: number, handled: boolean): Promise<void> {
  const session = await requireSession();
  await db
    .update(feedbacks)
    .set({ status: handled ? "handled" : "pending" })
    .where(eq(feedbacks.id, id));
  await logAudit(session.username, handled ? "feedback_handled" : "feedback_reopen", "feedback", id);
  revalidateAll();
}

export async function deleteFeedback(id: number): Promise<void> {
  const session = await requireSession();
  await db.delete(feedbacks).where(eq(feedbacks.id, id));
  await logAudit(session.username, "feedback_delete", "feedback", id);
  revalidateAll();
}

/* ------------------------------ 站点设置 ------------------------------ */

export async function updateSettings(formData: FormData): Promise<void> {
  const session = await requireSession();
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
  await logAudit(session.username, "update_settings", "settings", null, Object.keys(values).join(","));
  revalidateAll();
  redirect("/admin/settings?saved=1");
}

/* ------------------------------ 分类 ------------------------------ */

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
  const session = await requireSession();
  const data = readCategoryForm(formData);
  if (!data) return;
  const exists = await db
    .select({ id: categories.id })
    .from(categories)
    .where(or(eq(categories.slug, data.slug), eq(categories.name, data.name)))
    .limit(1);
  if (exists.length > 0) return;
  const [row] = await db.insert(categories).values(data).returning({ id: categories.id });
  await logAudit(session.username, "create_category", "category", row.id, `${data.name} (${data.slug})`);
  revalidateAll();
}

/** 修改分类名称 / slug / 排序 */
export async function updateCategory(id: number, formData: FormData): Promise<void> {
  const session = await requireSession();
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
  await logAudit(session.username, "update_category", "category", id, `${data.name} (${data.slug})`);
  revalidateAll();
}

/** 删除分类：仍被线报或提交引用时不允许删除 */
export async function deleteCategory(id: number): Promise<void> {
  const session = await requireSession();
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
  await logAudit(session.username, "delete_category", "category", id);
  revalidateAll();
}

/* ------------------------------ CSV 导入 ------------------------------ */

/** 简单 CSV 解析：支持双引号包裹与转义 */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

/** 批量导入线报 CSV（表头：title,url,category,summary,content,validity,expiresAt,isFeatured） */
export async function importPostsCsv(formData: FormData): Promise<void> {
  const session = await requireSession();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    redirect("/admin/posts/import?error=empty");
  }
  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) {
    redirect("/admin/posts/import?error=empty");
  }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);

  const cats = await db
    .select({ id: categories.id, slug: categories.slug, name: categories.name })
    .from(categories);
  const findCat = (v: string) => {
    const t = v.trim().toLowerCase();
    return cats.find((c) => c.slug.toLowerCase() === t || c.name === v.trim());
  };

  const now = new Date();
  let imported = 0;
  let skipped = 0;

  for (const r of rows.slice(1)) {
    const get = (name: string) => {
      const i = idx(name);
      return i >= 0 ? (r[i] ?? "").trim() : "";
    };
    const title = get("title");
    const url = get("url");
    const cat = findCat(get("category"));
    if (!title || !url || !cat) {
      skipped++;
      continue;
    }
    const validityRaw = get("validity").toLowerCase();
    const validity: Validity =
      validityRaw === "longterm" || validityRaw === "oneshot" ? validityRaw : "timed";
    const expiresAt = parseLocalDateTime(get("expiresat"));
    const schedule = normalizeSchedule(validity, expiresAt);
    const isFeatured = ["1", "true", "yes", "是"].includes(get("isfeatured").toLowerCase());
    await db.insert(posts).values({
      title,
      url,
      categoryId: cat.id,
      summary: get("summary") || null,
      content: get("content") || title,
      ...schedule,
      isFeatured,
      source: "official",
      isDisabled: false,
      isDraft: false,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    imported++;
  }

  await logAudit(session.username, "import_csv", "post", null, `imported=${imported} skipped=${skipped}`);
  revalidateAll();
  redirect(`/admin/posts/import?imported=${imported}&skipped=${skipped}`);
}
