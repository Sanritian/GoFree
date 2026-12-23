import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(submissions)
    .where(eq(submissions.status, "pending"));
  return Response.json({ count: Number(rows[0]?.count ?? 0) });
}
