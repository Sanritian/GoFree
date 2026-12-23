import { and, desc, eq, gt, isNull, like, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import type { PostSource, PostValidity, PostWithCategory } from "./types";
import { parseRequirements, parseTags } from "./ai";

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
  validity: posts.validity,
  isFeatured: posts.isFeatured,
  publishedAt: posts.publishedAt,
  expiresAt: posts.expiresAt,
  endedAt: posts.endedAt,
  vendor: posts.vendor,
  offerType: posts.offerType,
  region: posts.region,
  requirements: posts.requirements,
  value: posts.value,
  code: posts.code,
  riskNote: posts.riskNote,
  tags: posts.tags,
  stockStatus: posts.stockStatus,
  verifiedAt: posts.verifiedAt,
  trustLevel: posts.trustLevel,
  hasReferral: posts.hasReferral,
  suffix: posts.suffix,
  renewalPrice: posts.renewalPrice,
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
  validity: PostValidity;
  isFeatured: boolean;
  publishedAt: Date;
  expiresAt: Date | null;
  endedAt: Date | null;
  vendor: string | null;
  offerType: string | null;
  region: string | null;
  requirements: string | null;
  value: string | null;
  code: string | null;
  riskNote: string | null;
  tags: string | null;
  stockStatus: string;
  verifiedAt: Date | null;
  trustLevel: string | null;
  hasReferral: boolean;
  suffix: string | null;
  renewalPrice: string | null;
};

function toPost(row: Row, now: Date): PostWithCategory {
  const expiredByTime =
    row.validity === "timed" &&
    row.expiresAt !== null &&
    row.expiresAt.getTime() <= now.getTime();
  const { requirements, tags, ...rest } = row;
  return {
    ...rest,
    source: row.source === "community" ? "community" : "official",
    validity:
      row.validity === "longterm" || row.validity === "oneshot"
        ? row.validity
        : "timed",
    isExpired: row.endedAt !== null || expiredByTime,
    requirements: parseRequirements(requirements),
    tags: parseTags(tags),
  };
}

/** 已发布且未下线的线报；排序：精选优先，其次按发布时间倒序 */
export async function getPublishedPosts(opts?: {
  categorySlug?: string;
  includeExpired?: boolean;
  q?: string;
  limit?: number;
  vendor?: string;
  tag?: string;
  region?: string;
  offerType?: string;
  suffix?: string;
}): Promise<PostWithCategory[]> {
  const now = new Date();
  const conditions = [
    eq(posts.isDisabled, false),
    eq(posts.isDraft, false),
    isNull(posts.deletedAt),
    lte(posts.publishedAt, now),
  ];
  if (opts?.categorySlug) {
    conditions.push(eq(categories.slug, opts.categorySlug));
  }
  if (opts?.vendor) {
    conditions.push(eq(posts.vendor, opts.vendor));
  }
  if (opts?.region) {
    conditions.push(eq(posts.region, opts.region));
  }
  if (opts?.offerType) {
    conditions.push(eq(posts.offerType, opts.offerType));
  }
  if (opts?.tag) {
    const escapedTag = opts.tag.replace(/[%_\\]/g, (m) => `\\${m}`);
    conditions.push(like(posts.tags, `%${escapedTag}%`));
  }
  if (opts?.suffix) {
    const escapedSuffix = opts.suffix.replace(/[%_\\]/g, (m) => `\\${m}`);
    conditions.push(like(posts.suffix, `%${escapedSuffix}%`));
  }
  const q = opts?.q?.trim();
  if (q) {
    const escaped = q.replace(/[%_\\]/g, (m) => `\\${m}`);
    const pattern = `%${escaped}%`;
    conditions.push(
      or(
        like(posts.title, pattern),
        like(posts.summary, pattern),
        like(posts.content, pattern),
        like(posts.vendor, pattern),
        like(posts.tags, pattern),
        like(posts.value, pattern),
        like(posts.suffix, pattern),
        like(posts.renewalPrice, pattern),
      )!,
    );
  }
  if (!opts?.includeExpired) {
    conditions.push(isNull(posts.endedAt));
    conditions.push(
      or(
        isNull(posts.expiresAt),
        eq(posts.validity, "longterm"),
        eq(posts.validity, "oneshot"),
        gt(posts.expiresAt, now),
      )!,
    );
  }

  const query = db
    .select(baseColumns)
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(posts.isFeatured), desc(posts.publishedAt), desc(posts.id));
  const rows = opts?.limit ? await query.limit(opts.limit) : await query;

  return rows.map((r) => toPost(r, now));
}

export async function getPostById(id: number): Promise<PostWithCategory | null> {
  const now = new Date();
  const rows = await db
    .select(baseColumns)
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .where(
      and(
        eq(posts.id, id),
        eq(posts.isDisabled, false),
        eq(posts.isDraft, false),
        isNull(posts.deletedAt),
        lte(posts.publishedAt, now),
      ),
    )
    .limit(1);
  if (rows.length === 0) return null;
  return toPost(rows[0], now);
}
