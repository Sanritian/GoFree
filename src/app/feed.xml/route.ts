import { connection } from "next/server";
import { getPublishedPosts } from "@/lib/posts";
import { getSettings, siteUrl } from "@/lib/settings";

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  await connection();
  const [posts, settings] = await Promise.all([
    getPublishedPosts({ limit: 50 }),
    getSettings(),
  ]);
  const base = siteUrl();

  const items = posts
    .map((p) => {
      const link = `${base}/posts/${p.id}`;
      const desc = p.summary ?? p.content.replace(/\s+/g, " ").slice(0, 200);
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <category>${escapeXml(p.categoryName)}</category>
      <pubDate>${p.publishedAt.toUTCString()}</pubDate>
      <description>${escapeXml(desc)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(settings.siteName)}</title>
    <link>${escapeXml(base)}</link>
    <description>${escapeXml(settings.tagline)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
