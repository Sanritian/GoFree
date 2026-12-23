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

/**
 * 公开只读接口：返回全部已发布线报（默认不分页）。
 * 查询参数（均可选）：category=分类 slug；q=关键词；includeExpired=1 含已失效；
 * limit / offset 分页。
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
  const sliced =
    offset || limit
      ? all.slice(offset ?? 0, limit ? (offset ?? 0) + limit : undefined)
      : all;

  return NextResponse.json(
    {
      code: 0,
      total: all.length,
      data: sliced.map(serialize),
    },
    { headers: CORS },
  );
}
