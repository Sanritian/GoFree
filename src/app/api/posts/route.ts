import { NextResponse, type NextRequest } from "next/server";
import { connection } from "next/server";
import { getPublishedPosts } from "@/lib/posts";
import { getCategories } from "@/lib/categories";
import type { PostWithCategory } from "@/lib/types";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

function serialize(p: PostWithCategory) {
  return {
    id: p.id,
    title: p.title,
    summary: p.summary,
    content: p.content,
    url: p.url,
    category: { id: p.categoryId, slug: p.categorySlug, name: p.categoryName },
    source: p.source,
    validity: p.validity,
    vendor: p.vendor,
    offerType: p.offerType,
    value: p.value,
    requirements: p.requirements,
    code: p.code,
    tags: p.tags,
    hasReferral: p.hasReferral,
    isFeatured: p.isFeatured,
    publishedAt: p.publishedAt.toISOString(),
    expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
    endedAt: p.endedAt ? p.endedAt.toISOString() : null,
    isExpired: p.isExpired,
    verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
  };
}

/** 北京时区下的 yyyy-mm-dd */
function dayKeyCN(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
}

/**
 * 公开只读接口：返回全部已发布线报（默认不分页）。
 * 查询参数（均可选）：
 * - category=分类 slug；q=关键词；includeExpired=1 含已失效
 * - date=YYYY-MM-DD（按发布时间筛选某一天，北京时间）；today=1（今天）；yesterday=1（昨天）
 * - limit / offset 分页
 */
export async function GET(request: NextRequest) {
  await connection();
  const sp = request.nextUrl.searchParams;

  const category = sp.get("category")?.trim() || undefined;
  let categorySlug = category;
  if (categorySlug) {
    const cats = await getCategories();
    if (!cats.some((c) => c.slug === categorySlug)) categorySlug = undefined;
  }
  const q = sp.get("q")?.trim() || undefined;
  const includeExpired = ["1", "true", "yes"].includes(
    (sp.get("includeExpired") ?? "").toLowerCase(),
  );

  // 日期筛选：date=YYYY-MM-DD / today=1 / yesterday=1（均按北京时间）
  const isTruthy = (v: string | null) =>
    ["1", "true", "yes"].includes((v ?? "").toLowerCase());
  const todayFlag = isTruthy(sp.get("today"));
  const yesterdayFlag = isTruthy(sp.get("yesterday"));
  const dateRaw = sp.get("date")?.trim() || "";
  const targetDate = todayFlag
    ? dayKeyCN(new Date())
    : yesterdayFlag
      ? dayKeyCN(new Date(Date.now() - 86400000))
      : /^\d{4}-\d{2}-\d{2}$/.test(dateRaw)
        ? dateRaw
        : "";

  const limitRaw = Number(sp.get("limit"));
  const offsetRaw = Number(sp.get("offset"));
  const limit =
    Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 1000) : undefined;
  const offset =
    Number.isInteger(offsetRaw) && offsetRaw > 0 ? offsetRaw : undefined;

  const all = await getPublishedPosts({
    categorySlug,
    includeExpired,
    q,
  });
  const filtered = targetDate
    ? all.filter((p) => dayKeyCN(p.publishedAt) === targetDate)
    : all;
  const sliced =
    offset || limit
      ? filtered.slice(offset ?? 0, limit ? (offset ?? 0) + limit : undefined)
      : filtered;

  return NextResponse.json(
    {
      code: 0,
      date: targetDate || null,
      total: filtered.length,
      data: sliced.map(serialize),
    },
    { headers: CORS },
  );
}
