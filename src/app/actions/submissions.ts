"use server";

import { headers } from "next/headers";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { validateSubmission } from "@/lib/submissions";
import { rateLimit } from "@/lib/rate-limit";

export type CreateSubmissionResult = { ok: boolean; error?: string; id?: number };

/** 游客提交线报：蜜罐 + 填写时长 + IP 限频 + 字段校验 */
export async function createSubmission(
  input: unknown,
  honeypot: string,
  formStartedAt: number,
): Promise<CreateSubmissionResult> {
  // 蜜罐被填写：视为机器人，静默成功
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return { ok: true };
  }

  // 填写时长 < 3 秒：视为机器人
  if (!formStartedAt || Date.now() - formStartedAt < 3000) {
    return { ok: false, error: "提交太快了，请稍等几秒再试" };
  }

  const h = await headers();
  const ip = (
    h.get("x-forwarded-for")?.split(",")[0] ??
    h.get("x-real-ip") ??
    "unknown"
  ).trim();
  const userAgent = h.get("user-agent") ?? "";

  const rl = rateLimit(`submit:${ip}`, { limit: 3, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return { ok: false, error: "提交太频繁了，请 10 分钟后再试" };
  }

  const v = await validateSubmission(input);
  if (!v.ok) {
    return { ok: false, error: v.error };
  }

  const [row] = await db
    .insert(submissions)
    .values({
      title: v.data.title,
      content: v.data.content,
      url: v.data.url,
      categoryId: v.data.categoryId,
      nickname: v.data.nickname ?? null,
      contact: v.data.contact ?? null,
      validity: v.data.validity,
      ip,
      userAgent,
      status: "pending",
    })
    .returning({ id: submissions.id });

  return { ok: true, id: row.id };
}
