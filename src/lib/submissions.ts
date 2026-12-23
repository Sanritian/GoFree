import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { containsBlockedKeyword, getBlocklist, isBlockedHost } from "./blocklist";

export type SubmissionValidity = "timed" | "longterm" | "oneshot";

export type CreateSubmissionInput = {
  title: string;
  content: string;
  url: string;
  categorySlug: string;
  nickname?: string;
  contact?: string;
  validity?: SubmissionValidity;
};

export type ValidationResult =
  | {
      ok: true;
      data: CreateSubmissionInput & {
        categoryId: number;
        validity: SubmissionValidity;
      };
    }
  | { ok: false; error: string };

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export async function validateSubmission(input: unknown): Promise<ValidationResult> {
  if (typeof input !== "object" || input === null) {
    return { ok: false, error: "提交内容格式不正确" };
  }
  const raw = input as Record<string, unknown>;
  const title = str(raw.title);
  const content = str(raw.content);
  const url = str(raw.url);
  const categorySlug = str(raw.categorySlug);
  const nickname = str(raw.nickname);
  const contact = str(raw.contact);
  const rawValidity = str(raw.validity);
  const validity: SubmissionValidity =
    rawValidity === "longterm" || rawValidity === "oneshot" ? rawValidity : "timed";

  if (title.length < 1 || title.length > 80) {
    return { ok: false, error: "标题需为 1–80 个字" };
  }
  if (content.length > 2000) {
    return { ok: false, error: "补充说明不能超过 2000 字" };
  }
  if (nickname.length > 20) {
    return { ok: false, error: "称呼不能超过 20 字" };
  }
  if (contact.length > 50) {
    return { ok: false, error: "联系方式不能超过 50 字" };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, error: "请填写完整的活动链接（以 http:// 或 https:// 开头）" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "活动链接必须以 http:// 或 https:// 开头" };
  }
  const blocklist = await getBlocklist();
  if (isBlockedHost(url, blocklist.hosts)) {
    return { ok: false, error: "该链接域名不在收录范围内" };
  }
  const hit = containsBlockedKeyword(`${title}\n${content}`, blocklist.keywords);
  if (hit) {
    return { ok: false, error: "提交内容包含不允许发布的信息" };
  }

  if (!categorySlug) {
    return { ok: false, error: "请选择分类" };
  }
  const cat = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, categorySlug))
    .limit(1);
  if (cat.length === 0) {
    return { ok: false, error: "分类不存在" };
  }

  return {
    ok: true,
    data: {
      title,
      content,
      url,
      categorySlug,
      nickname: nickname || undefined,
      contact: contact || undefined,
      validity,
      categoryId: cat[0].id,
    },
  };
}
