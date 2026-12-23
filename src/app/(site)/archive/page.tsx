import { Suspense } from "react";
import { NarrowSkeleton } from "@/components/skeleton";
import { MaintenanceScreen } from "@/components/maintenance";
import { getSettings } from "@/lib/settings";
import Link from "next/link";
import { connection } from "next/server";
import { getPublishedPosts } from "@/lib/posts";
import { toPostView } from "@/components/post-view";
import { PostItem } from "@/components/post-item";
import { formatDate } from "@/components/format";

export const metadata = { title: "往期归档" };

export default function ArchivePage() {
  return (
    <Suspense
      fallback={
        <NarrowSkeleton />
      }
    >
      <ArchiveContent />
    </Suspense>
  );
}

async function ArchiveContent() {
  await connection();
  const settings = await getSettings();
  if (settings.maintenanceMode === "1") {
    return <MaintenanceScreen message={settings.maintenanceMessage} />;
  }
  const posts = await getPublishedPosts({ includeExpired: true, limit: 200 });
  const now = new Date();
  const expired = posts.filter((p) => p.isExpired).map((p) => toPostView(p, now));

  const groups = new Map<string, { title: string; posts: typeof expired }>();
  for (const p of expired) {
    let g = groups.get(p.dayDate);
    if (!g) {
      g = { title: formatDate(p.publishedAt), posts: [] };
      groups.set(p.dayDate, g);
    }
    g.posts.push(p);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <h1 className="font-serif text-[24px] font-bold">往期归档</h1>
      <p className="mt-1.5 text-[14px] text-ink-2">
        已失效的线报保留作存档，共 {expired.length} 条。
        <Link href="/" className="ml-2 text-brand hover:text-brand-dark">
          返回首页
        </Link>
      </p>

      {expired.length === 0 ? (
        <p className="mt-8 text-[13px] text-ink-3">还没有已失效的线报。</p>
      ) : (
        [...groups.entries()].map(([key, group]) => (
          <section key={key} className="mt-8" aria-label={group.title}>
            <div className="mb-1.5 flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-[18px] font-bold text-ink-2">{group.title}</h2>
              <p className="text-[12px] tabular-nums text-ink-3">{group.posts.length} 条</p>
            </div>
            <div className="border-t border-line-strong">
              {group.posts.map((p) => (
                <PostItem key={p.id} post={p} />
              ))}
            </div>
          </section>
        ))
      )}
    </main>
  );
}
