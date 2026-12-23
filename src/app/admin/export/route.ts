import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts, submissions } from "@/db/schema";
import { getSession } from "@/lib/auth";

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const format = new URL(request.url).searchParams.get("format") === "json" ? "json" : "csv";

  const [postRows, subRows] = await Promise.all([
    db
      .select({
        id: posts.id,
        title: posts.title,
        summary: posts.summary,
        content: posts.content,
        url: posts.url,
        category: categories.name,
        source: posts.source,
        validity: posts.validity,
        isFeatured: posts.isFeatured,
        isDisabled: posts.isDisabled,
        publishedAt: posts.publishedAt,
        expiresAt: posts.expiresAt,
        endedAt: posts.endedAt,
      })
      .from(posts)
      .innerJoin(categories, eq(posts.categoryId, categories.id))
      .orderBy(desc(posts.publishedAt)),
    db
      .select({
        id: submissions.id,
        title: submissions.title,
        url: submissions.url,
        category: categories.name,
        status: submissions.status,
        nickname: submissions.nickname,
        contact: submissions.contact,
        reviewerNote: submissions.reviewerNote,
        createdAt: submissions.createdAt,
        reviewedAt: submissions.reviewedAt,
      })
      .from(submissions)
      .innerJoin(categories, eq(submissions.categoryId, categories.id))
      .orderBy(desc(submissions.createdAt)),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), posts: postRows, submissions: subRows }, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="gofree-export-${stamp}.json"`,
      },
    });
  }

  const header = [
    "id",
    "title",
    "summary",
    "url",
    "category",
    "source",
    "validity",
    "isFeatured",
    "isDisabled",
    "publishedAt",
    "expiresAt",
    "endedAt",
  ];
  const lines = [
    header.join(","),
    ...postRows.map((p) =>
      [
        p.id,
        p.title,
        p.summary ?? "",
        p.url,
        p.category,
        p.source,
        p.validity,
        p.isFeatured,
        p.isDisabled,
        p.publishedAt?.toISOString() ?? "",
        p.expiresAt?.toISOString() ?? "",
        p.endedAt?.toISOString() ?? "",
      ]
        .map(csvCell)
        .join(","),
    ),
  ];

  return new Response(`\uFEFF${lines.join("\n")}\n`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="gofree-posts-${stamp}.csv"`,
    },
  });
}
