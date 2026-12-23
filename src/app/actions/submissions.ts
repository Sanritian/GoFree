"use server";

import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { posts, submissions } from "@/db/schema";
import { validateSubmission } from "@/lib/submissions";
import { rateLimit } from "@/lib/rate-limit";
import { notifyNewSubmission } from "@/lib/notify";
import { normalizeUrl } from "@/lib/normalize";
import { getSettings } from "@/lib/settings";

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

  // 后台可暂停网友提交
  const settings = await getSettings();
  if (settings.submissionsEnabled === "0") {
    return { ok: false, error: "暂时暂停网友提交，请稍后再试" };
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

  // 同链接去重：已发布或待审中的链接不重复收录
  const target = normalizeUrl(v.data.url);
  const [allPosts, pendingSubs] = await Promise.all([
    db
      .select({ url: posts.url })
      .from(posts)
      .where(and(eq(posts.isDisabled, false))),
    db
      .select({ url: submissions.url })
      .from(submissions)
      .where(eq(submissions.status, "pending")),
  ]);
  if (allPosts.some((p) => normalizeUrl(p.url) === target)) {
    return { ok: false, error: "这条活动链接已经收录过了，去首页看看" };
  }
  if (pendingSubs.some((s) => normalizeUrl(s.url) === target)) {
    return { ok: false, error: "这条链接已有人提交，正在审核中" };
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
      vendor: v.data.vendor ?? null,
      offerType: v.data.offerType ?? null,
      region: v.data.region ?? null,
      requirements: v.data.requirements?.length ? v.data.requirements.join(",") : null,
      value: v.data.value ?? null,
      code: v.data.code ?? null,
      riskNote: v.data.riskNote ?? null,
      tags: v.data.tags?.length ? v.data.tags.join(",") : null,
      hasReferral: v.data.hasReferral ?? false,
      suffix: v.data.suffix ?? null,
      renewalPrice: v.data.renewalPrice ?? null,
      ip,
      userAgent,
      status: "pending",
    })
    .returning({ id: submissions.id });

  // 通知（未配置渠道时静默跳过，失败不影响提交）
  try {
    await notifyNewSubmission(
      `【新线报待审 #${row.id}】${v.data.title}\n分类：${v.data.categorySlug} · 类型：${v.data.validity}\n链接：${v.data.url}\n提交人：${v.data.nickname ?? "匿名网友"}\n审核后台：/admin`,
    );
  } catch {
    // ignore
  }

  return { ok: true, id: row.id };
}
