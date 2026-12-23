import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, feedbacks, posts, submissions } from "@/db/schema";
import { getSession } from "@/lib/auth";

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(header: string[], rows: unknown[][]): string {
  return `\uFEFF${[header.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n")}\n`;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "json" ? "json" : "csv";
  const type = url.searchParams.get("type") ?? "posts";
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    const [postRows, subRows, feedbackRows] = await Promise.all([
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
          isDraft: posts.isDraft,
          vendor: posts.vendor,
          offerType: posts.offerType,
          region: posts.region,
          requirements: posts.requirements,
          value: posts.value,
          code: posts.code,
          riskNote: posts.riskNote,
          tags: posts.tags,
          stockStatus: posts.stockStatus,
          trustLevel: posts.trustLevel,
          hasReferral: posts.hasReferral,
          suffix: posts.suffix,
          renewalPrice: posts.renewalPrice,
          verifiedAt: posts.verifiedAt,
          publishedAt: posts.publishedAt,
          expiresAt: posts.expiresAt,
          endedAt: posts.endedAt,
          deletedAt: posts.deletedAt,
        })
        .from(posts)
        .innerJoin(categories, eq(posts.categoryId, categories.id))
        .orderBy(desc(posts.publishedAt)),
      db
        .select({
          id: submissions.id,
          title: submissions.title,
          content: submissions.content,
          url: submissions.url,
          category: categories.name,
          validity: submissions.validity,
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
      db
        .select({
          id: feedbacks.id,
          postId: feedbacks.postId,
          kind: feedbacks.kind,
          message: feedbacks.message,
          contact: feedbacks.contact,
          status: feedbacks.status,
          createdAt: feedbacks.createdAt,
        })
        .from(feedbacks)
        .orderBy(desc(feedbacks.createdAt)),
    ]);
    return new Response(
      JSON.stringify(
        { exportedAt: new Date().toISOString(), posts: postRows, submissions: subRows, feedbacks: feedbackRows },
        null,
        2,
      ),
      {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "content-disposition": `attachment; filename="gofree-export-${stamp}.json"`,
        },
      },
    );
  }

  if (type === "submissions") {
    const rows = await db
      .select({
        id: submissions.id,
        title: submissions.title,
        content: submissions.content,
        url: submissions.url,
        category: categories.name,
        validity: submissions.validity,
        status: submissions.status,
        nickname: submissions.nickname,
        contact: submissions.contact,
        reviewerNote: submissions.reviewerNote,
        createdAt: submissions.createdAt,
        reviewedAt: submissions.reviewedAt,
      })
      .from(submissions)
      .innerJoin(categories, eq(submissions.categoryId, categories.id))
      .orderBy(desc(submissions.createdAt));
    const csv = toCsv(
      ["id", "title", "content", "url", "category", "validity", "status", "nickname", "contact", "reviewerNote", "createdAt", "reviewedAt"],
      rows.map((r) => [
        r.id,
        r.title,
        r.content,
        r.url,
        r.category,
        r.validity,
        r.status,
        r.nickname ?? "",
        r.contact ?? "",
        r.reviewerNote ?? "",
        r.createdAt?.toISOString() ?? "",
        r.reviewedAt?.toISOString() ?? "",
      ]),
    );
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="gofree-submissions-${stamp}.csv"`,
      },
    });
  }

  if (type === "feedbacks") {
    const rows = await db.select().from(feedbacks).orderBy(desc(feedbacks.createdAt));
    const csv = toCsv(
      ["id", "postId", "kind", "message", "contact", "status", "createdAt"],
      rows.map((r) => [r.id, r.postId ?? "", r.kind, r.message, r.contact ?? "", r.status, r.createdAt?.toISOString() ?? ""]),
    );
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="gofree-feedbacks-${stamp}.csv"`,
      },
    });
  }

  const postRows = await db
    .select({
      id: posts.id,
      title: posts.title,
      summary: posts.summary,
      url: posts.url,
      category: categories.name,
      source: posts.source,
      validity: posts.validity,
      isFeatured: posts.isFeatured,
      isDisabled: posts.isDisabled,
      isDraft: posts.isDraft,
      vendor: posts.vendor,
      offerType: posts.offerType,
      region: posts.region,
      value: posts.value,
      tags: posts.tags,
      stockStatus: posts.stockStatus,
      suffix: posts.suffix,
      renewalPrice: posts.renewalPrice,
      publishedAt: posts.publishedAt,
      expiresAt: posts.expiresAt,
      endedAt: posts.endedAt,
      deletedAt: posts.deletedAt,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .orderBy(desc(posts.publishedAt));

  const csv = toCsv(
    ["id", "title", "summary", "url", "category", "source", "validity", "isFeatured", "isDisabled", "isDraft", "vendor", "offerType", "region", "value", "tags", "stockStatus", "suffix", "renewalPrice", "publishedAt", "expiresAt", "endedAt", "deletedAt"],
    postRows.map((p) => [
      p.id,
      p.title,
      p.summary ?? "",
      p.url,
      p.category,
      p.source,
      p.validity,
      p.isFeatured,
      p.isDisabled,
      p.isDraft,
      p.vendor ?? "",
      p.offerType ?? "",
      p.region ?? "",
      p.value ?? "",
      p.tags ?? "",
      p.stockStatus,
      p.suffix ?? "",
      p.renewalPrice ?? "",
      p.publishedAt?.toISOString() ?? "",
      p.expiresAt?.toISOString() ?? "",
      p.endedAt?.toISOString() ?? "",
      p.deletedAt?.toISOString() ?? "",
    ]),
  );

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="gofree-posts-${stamp}.csv"`,
    },
  });
}
