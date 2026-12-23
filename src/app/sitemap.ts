import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getPublishedPosts } from "@/lib/posts";
import { siteUrl } from "@/lib/settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  const posts = await getPublishedPosts({ includeExpired: true, limit: 1000 });
  const now = new Date();

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/archive`, lastModified: now, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/submit`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/feedback`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    ...posts.map((p) => ({
      url: `${base}/posts/${p.id}`,
      lastModified: p.publishedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
