import { NextResponse, type NextRequest } from "next/server";
import { connection } from "next/server";
import { getPostById } from "@/lib/posts";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/** 公开只读接口：单条线报详情（只返回已发布、未下线、非草稿、未删除的） */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return NextResponse.json({ code: 1, error: "无效的 ID" }, { status: 400, headers: CORS });
  }
  const post = await getPostById(postId);
  if (!post) {
    return NextResponse.json({ code: 1, error: "线报不存在" }, { status: 404, headers: CORS });
  }
  return NextResponse.json(
    {
      code: 0,
      data: {
        id: post.id,
        title: post.title,
        summary: post.summary,
        content: post.content,
        url: post.url,
        category: { id: post.categoryId, slug: post.categorySlug, name: post.categoryName },
        source: post.source,
        validity: post.validity,
        vendor: post.vendor,
        offerType: post.offerType,
        value: post.value,
        requirements: post.requirements,
        code: post.code,
        tags: post.tags,
        hasReferral: post.hasReferral,
        isFeatured: post.isFeatured,
        publishedAt: post.publishedAt.toISOString(),
        expiresAt: post.expiresAt ? post.expiresAt.toISOString() : null,
        endedAt: post.endedAt ? post.endedAt.toISOString() : null,
        isExpired: post.isExpired,
        verifiedAt: post.verifiedAt ? post.verifiedAt.toISOString() : null,
      },
    },
    { headers: CORS },
  );
}
