import { and, desc, eq, gt, isNull, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import type { PostSource, PostWithCategory } from "./types";

const baseColumns = {
  id: posts.id,
  title: posts.title,
  summary: posts.summary,
  content: posts.content,
  url: posts.url,
  categoryId: posts.categoryId,
  categorySlug: categories.slug,
  categoryName: categories.name,
  source: posts.source,
  isFeatured: posts.isFeatured,
  publishedAt: posts.publishedAt,
  expiresAt: posts.expiresAt,
};

type Row = {
  id: number;
  title: string;
  summary: string | null;
  content: string;
  url: string;
  categoryId: number;
  categorySlug: string;
  categoryName: string;
  source: PostSource;
  isFeatured: boolean;
  publishedAt: Date;
  expiresAt: Date | null;
};

function toPost(row: Row, now: Date): PostWithCategory {
  return {
    ...row,
    source: row.source === "community" ? "community" : "official",
    isExpired: row.expiresAt !== null && row.expiresAt.getTime() <= now.getTime(),
  };
}

/** 已发布且未下线的线报；排序：精选优先，其次按发布时间倒序 */
export async function getPublishedPosts(opts?: {
  categorySlug?: string;
  includeExpired?: boolean;
}): Promise<PostWithCategory[]> {
  const now = new Date();
  const conditions = [eq(posts.isDisabled, false), lte(posts.publishedAt, now)];
  if (opts?.categorySlug) {
    conditions.push(eq(categories.slug, opts.categorySlug));
  }
  if (!opts?.includeExpired) {
    conditions.push(or(isNull(posts.expiresAt), gt(posts.expiresAt, now))!);
  }

  const rows = await db
    .select(baseColumns)
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(posts.isFeatured), desc(posts.publishedAt), desc(posts.id));

  return rows.map((r) => toPost(r, now));
}

export async function getPostById(id: number): Promise<PostWithCategory | null> {
  const now = new Date();
  const rows = await db
    .select(baseColumns)
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(eq(posts.id, id), eq(posts.isDisabled, false), lte(posts.publishedAt, now)))
    .limit(1);
  if (rows.length === 0) return null;
  return toPost(rows[0], now);
}
