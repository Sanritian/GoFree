"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { posts, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";

/** 把 datetime-local 值（按北京时间理解）转成 Date */
function parseLocalDateTime(value: string): Date | null {
  const v = value.trim();
  if (!v) return null;
  const d = new Date(`${v.length === 16 ? `${v}:00` : v}+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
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
  const [post] = await db
    .insert(posts)
    .values({
      title: sub.title,
      summary: null,
      content: sub.content || sub.title,
      url: sub.url,
      categoryId: sub.categoryId,
      source: "community",
      isFeatured: false,
      isDisabled: false,
      publishedAt: now,
      expiresAt: null,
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

  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const categoryId = Number(formData.get("categoryId"));
  const expiresAt = parseLocalDateTime(String(formData.get("expiresAt") ?? ""));
  const isFeatured = formData.get("isFeatured") === "on";
  if (!title || !url || !Number.isInteger(categoryId)) return;

  const now = new Date();
  const [post] = await db
    .insert(posts)
    .values({
      title,
      summary: summary || null,
      content: content || title,
      url,
      categoryId,
      source: "community",
      isFeatured,
      isDisabled: false,
      publishedAt: now,
      expiresAt,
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

/** 下线 / 恢复一条已发布线报 */
export async function setPostDisabled(id: number, disabled: boolean): Promise<void> {
  await requireSession();
  await db
    .update(posts)
    .set({ isDisabled: disabled, updatedAt: new Date() })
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
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const categoryId = Number(formData.get("categoryId"));
  const expiresAt = parseLocalDateTime(String(formData.get("expiresAt") ?? ""));
  const isFeatured = formData.get("isFeatured") === "on";
  if (!title || !url || !Number.isInteger(categoryId)) return;

  await db
    .update(posts)
    .set({
      title,
      summary: summary || null,
      content: content || title,
      url,
      categoryId,
      isFeatured,
      expiresAt,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));

  revalidateAll();
  redirect("/admin/posts");
}
