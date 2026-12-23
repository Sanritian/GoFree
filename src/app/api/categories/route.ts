import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getCategories } from "@/lib/categories";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/** 公开只读接口：全部分类 */
export async function GET() {
  await connection();
  const categories = await getCategories();
  return NextResponse.json({ code: 0, data: categories }, { headers: CORS });
}
