"use server";

import { headers } from "next/headers";
import { db } from "@/db";
import { feedbacks } from "@/db/schema";
import { rateLimit } from "@/lib/rate-limit";

export type FeedbackResult = { ok: boolean; error?: string };

const KINDS = ["ended", "broken", "changed", "other"] as const;

/** 游客纠错反馈 */
export async function createFeedback(input: {
  postId?: number | null;
  kind?: string;
  message?: string;
  contact?: string;
}): Promise<FeedbackResult> {
  const kind = KINDS.includes(input.kind as (typeof KINDS)[number])
    ? (input.kind as (typeof KINDS)[number])
    : "other";
  const message = String(input.message ?? "").trim();
  const contact = String(input.contact ?? "").trim();
  const postId =
    typeof input.postId === "number" && Number.isInteger(input.postId) && input.postId > 0
      ? input.postId
      : null;

  if (message.length < 2 || message.length > 500) {
    return { ok: false, error: "请填写 2–500 字的说明" };
  }
  if (contact.length > 50) {
    return { ok: false, error: "联系方式不能超过 50 字" };
  }

  const h = await headers();
  const ip = (
    h.get("x-forwarded-for")?.split(",")[0] ??
    h.get("x-real-ip") ??
    "unknown"
  ).trim();
  const rl = rateLimit(`feedback:${ip}`, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return { ok: false, error: "提交太频繁了，请稍后再试" };
  }

  await db.insert(feedbacks).values({
    postId,
    kind,
    message,
    contact: contact || null,
    ip,
    status: "pending",
  });
  return { ok: true };
}
