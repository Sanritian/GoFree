import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts, submissions } from "@/db/schema";
import { containsBlockedKeyword, getBlocklist, isBlockedHost } from "./blocklist";
import { normalizeUrl } from "./normalize";
import { notifyNewSubmission } from "./notify";
import { rateLimit } from "./rate-limit";
import { getSettings } from "./settings";

export type SubmissionValidity = "timed" | "longterm" | "oneshot";

export type CreateSubmissionInput = {
  title: string;
  content: string;
  url: string;
  categorySlug: string;
  nickname?: string;
  contact?: string;
  validity?: SubmissionValidity;
  vendor?: string;
  offerType?: string;
  requirements?: string[];
  value?: string;
  code?: string;
  tags?: string[];
  hasReferral?: boolean;
};

export type CreateSubmissionResult = {
  ok: boolean;
  error?: string;
  id?: number;
  /** 失败时建议的 HTTP 状态码（API 使用；网页表单忽略） */
  status?: number;
};

type SubmitContext = { ip: string; userAgent: string };

/**
 * 提交线报核心流程（网页 Server Action 与公开 API 共用）：
 * 开关检查 + IP 限频 + 字段校验 + 同链接去重 + 入库 + 通知。
 * 蜜罐 / 填写时长等防刷校验由调用方按入口自行处理。
 */
export async function submitLinepost(
  input: unknown,
  ctx: SubmitContext,
): Promise<CreateSubmissionResult> {
  // 后台可暂停网友提交
  const settings = await getSettings();
  if (settings.submissionsEnabled === "0") {
    return { ok: false, error: "暂时暂停网友提交，请稍后再试", status: 503 };
  }

  const rl = rateLimit(`submit:${ctx.ip}`, { limit: 3, windowMs: 10 * 60 * 1000 });
  if (!rl.ok) {
    return { ok: false, error: "提交太频繁了，请 10 分钟后再试", status: 429 };
  }

  const v = await validateSubmission(input);
  if (!v.ok) {
    return { ok: false, error: v.error, status: 400 };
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
    return { ok: false, error: "这条活动链接已经收录过了，去首页看看", status: 409 };
  }
  if (pendingSubs.some((s) => normalizeUrl(s.url) === target)) {
    return { ok: false, error: "这条链接已有人提交，正在审核中", status: 409 };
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
      requirements: v.data.requirements?.length ? v.data.requirements.join(",") : null,
      value: v.data.value ?? null,
      code: v.data.code ?? null,
      tags: v.data.tags?.length ? v.data.tags.join(",") : null,
      hasReferral: v.data.hasReferral ?? false,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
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

  const vendor = str(raw.vendor).slice(0, 40) || undefined;
  const offerType = str(raw.offerType).slice(0, 30) || undefined;
  const value = str(raw.value).slice(0, 60) || undefined;
  const code = str(raw.code).slice(0, 120) || undefined;
  const requirements = Array.isArray(raw.requirements)
    ? raw.requirements
        .filter((x): x is string => typeof x === "string")
        .flatMap((x) => x.split(/[,，]+/))
        .map((x) => x.trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 10)
    : [];
  const hasReferral = raw.hasReferral === true;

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
      vendor,
      offerType,
      requirements,
      value,
      code,
      tags,
      hasReferral,
      categoryId: cat[0].id,
    },
  };
}
