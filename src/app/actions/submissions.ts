"use server";

import { headers } from "next/headers";
import { submitLinepost, type CreateSubmissionResult } from "@/lib/submissions";

export type { CreateSubmissionResult };

/** 游客提交线报（网页表单）：蜜罐 + 填写时长 + 核心提交流程 */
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

  return submitLinepost(input, { ip, userAgent });
}
