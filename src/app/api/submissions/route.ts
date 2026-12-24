import { NextResponse, type NextRequest } from "next/server";
import { submitLinepost } from "@/lib/submissions";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0] ??
    request.headers.get("x-real-ip") ??
    "unknown"
  ).trim();
}

/**
 * 公开提交接口（无需鉴权）：提交一条线报进入待审队列。
 * 与网页表单共用校验、限频（每 IP 10 分钟 3 次）、同链接去重与通知逻辑。
 *
 * POST /api/submissions
 * Content-Type: application/json
 * {
 *   "title": "必填，1–80 字",
 *   "content": "补充说明，可空，≤2000 字",
 *   "url": "必填，活动链接 http(s)://...",
 *   "categorySlug": "必填，分类 slug，可通过 GET /api/categories 获取",
 *   "nickname": "选填，≤20 字",
 *   "contact": "选填，≤50 字",
 *   "validity": "timed（默认）| longterm | oneshot",
 *   "vendor": "选填，≤40 字",
 *   "offerType": "选填，≤30 字",
 *   "value": "选填，≤60 字",
 *   "code": "选填，≤120 字",
 *   "requirements": ["选填，最多 8 项"],
 *   "tags": ["选填，最多 10 项"],
 *   "hasReferral": false
 * }
 *
 * 成功：{ "code": 0, "data": { "id": 123, "status": "pending" } }
 * 失败：{ "code": 1, "error": "原因" }，HTTP 400 / 409 / 429 / 503
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: 1, error: "请求体必须是合法的 JSON" },
      { status: 400, headers: CORS },
    );
  }

  const userAgent = request.headers.get("user-agent") ?? "";
  const result = await submitLinepost(body, { ip: clientIp(request), userAgent });

  if (!result.ok) {
    return NextResponse.json(
      { code: 1, error: result.error ?? "提交失败，请稍后再试" },
      { status: result.status ?? 400, headers: CORS },
    );
  }

  return NextResponse.json(
    { code: 0, data: { id: result.id, status: "pending" } },
    { status: 201, headers: CORS },
  );
}
