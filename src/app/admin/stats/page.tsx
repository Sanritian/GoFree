import { Suspense } from "react";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, feedbacks, posts, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import Link from "next/link";
import { AdminNav } from "../admin-nav";
import { AdminSkeleton } from "@/components/skeleton";
import { normalizeUrl } from "@/lib/normalize";

export default function AdminStatsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminStatsContent />
    </Suspense>
  );
}

function dayKeyCN(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
}

async function AdminStatsContent() {
  await connection();
  await requireSession();

  const [subs, allPosts, cats, pendingFeedbacks] = await Promise.all([
    db
      .select({
        id: submissions.id,
        status: submissions.status,
        createdAt: submissions.createdAt,
        reviewedAt: submissions.reviewedAt,
      })
      .from(submissions),
    db
      .select({
        id: posts.id,
        title: posts.title,
        url: posts.url,
        categoryId: posts.categoryId,
        validity: posts.validity,
        expiresAt: posts.expiresAt,
        endedAt: posts.endedAt,
        isDraft: posts.isDraft,
        isDisabled: posts.isDisabled,
        deletedAt: posts.deletedAt,
        publishedAt: posts.publishedAt,
      })
      .from(posts),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .orderBy(categories.sortOrder),
    db.select({ id: feedbacks.id }).from(feedbacks).where(eq(feedbacks.status, "pending")),
  ]);

  const now = new Date();
  const todayKey = dayKeyCN(now);
  const approved = subs.filter((s) => s.status === "approved").length;
  const rejected = subs.filter((s) => s.status === "rejected").length;
  const pending = subs.filter((s) => s.status === "pending").length;
  const reviewed = subs.filter((s) => s.reviewedAt !== null);
  const avgReviewMin =
    reviewed.length > 0
      ? Math.round(
          reviewed.reduce(
            (sum, s) => sum + (s.reviewedAt!.getTime() - s.createdAt.getTime()),
            0,
          ) /
            reviewed.length /
            60000,
        )
      : null;

  // 近 7 天每日提交量
  const days: { key: string; label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = dayKeyCN(d);
    days.push({
      key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      count: subs.filter((s) => dayKeyCN(s.createdAt) === key).length,
    });
  }
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  const activePosts = allPosts.filter((p) => p.deletedAt === null);
  const draftCount = activePosts.filter((p) => p.isDraft).length;
  const scheduledCount = activePosts.filter(
    (p) => !p.isDraft && p.publishedAt.getTime() > now.getTime(),
  ).length;
  const expiring24h = activePosts.filter(
    (p) =>
      !p.isDraft &&
      !p.isDisabled &&
      p.validity === "timed" &&
      p.endedAt === null &&
      p.expiresAt !== null &&
      p.expiresAt.getTime() > now.getTime() &&
      p.expiresAt.getTime() <= now.getTime() + 86400000,
  ).length;

  // 数据健康检查
  const livePosts = activePosts.filter((p) => !p.isDraft);
  const timedNoExpiry = livePosts.filter(
    (p) => p.validity === "timed" && p.expiresAt === null,
  );
  const staleManual = livePosts.filter(
    (p) =>
      p.validity !== "timed" &&
      p.endedAt === null &&
      !p.isDisabled &&
      p.publishedAt.getTime() < now.getTime() - 30 * 86400000,
  );
  const urlGroups = new Map<string, typeof livePosts>();
  for (const p of livePosts) {
    const key = normalizeUrl(p.url);
    urlGroups.set(key, [...(urlGroups.get(key) ?? []), p]);
  }
  const dupGroups = [...urlGroups.entries()].filter(([, list]) => list.length > 1);

  const catCounts = cats
    .map((c) => ({
      name: c.name,
      count: activePosts.filter((p) => p.categoryId === c.id).length,
    }))
    .sort((a, b) => b.count - a.count);
  const maxCat = Math.max(1, ...catCounts.map((c) => c.count));

  const cards = [
    { label: "今日提交", value: subs.filter((s) => dayKeyCN(s.createdAt) === todayKey).length },
    { label: "近 7 天提交", value: days.reduce((a, b) => a + b.count, 0) },
    { label: "待审", value: pending },
    { label: "已通过", value: approved },
    { label: "已驳回", value: rejected },
    {
      label: "通过率",
      value: approved + rejected > 0 ? `${Math.round((approved / (approved + rejected)) * 100)}%` : "—",
    },
    { label: "平均审核用时", value: avgReviewMin !== null ? `${avgReviewMin} 分钟` : "—" },
    { label: "待处理纠错", value: pendingFeedbacks.length },
    { label: "草稿 / 定时", value: `${draftCount} / ${scheduledCount}` },
    { label: "24h 内到期", value: expiring24h },
  ];

  return (
    <>
      <AdminNav active="stats" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">数据统计</h1>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {cards.map((c) => (
            <div key={c.label} className="border border-line-strong bg-surface px-4 py-3">
              <p className="text-[12px] text-ink-3">{c.label}</p>
              <p className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-ink">
                {c.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="border border-line-strong bg-surface px-4 py-4">
            <h2 className="font-serif text-[17px] font-bold">近 7 天提交量</h2>
            <div className="mt-4 flex h-40 items-end gap-3">
              {days.map((d) => (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="font-mono text-[12px] tabular-nums text-ink-2">{d.count}</span>
                  <div
                    className="w-full bg-brand/80"
                    style={{ height: `${Math.max(2, (d.count / maxDay) * 110)}px` }}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] tabular-nums text-ink-3">{d.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-line-strong bg-surface px-4 py-4">
            <h2 className="font-serif text-[17px] font-bold">分类分布（不含回收站）</h2>
            <ul className="mt-3 space-y-2.5">
              {catCounts.map((c) => (
                <li key={c.name} className="flex items-center gap-3 text-[13px]">
                  <span className="w-20 shrink-0 text-ink-2">{c.name}</span>
                  <span className="h-3 flex-1 bg-paper">
                    <span
                      className="block h-3 bg-ink/70"
                      style={{ width: `${(c.count / maxCat) * 100}%` }}
                    />
                  </span>
                  <span className="w-8 shrink-0 text-right font-mono tabular-nums text-ink">
                    {c.count}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="mt-6 border border-line-strong bg-surface px-4 py-4" aria-labelledby="health-title">
          <h2 id="health-title" className="font-serif text-[17px] font-bold">
            数据健康检查
          </h2>
          {timedNoExpiry.length === 0 && staleManual.length === 0 && dupGroups.length === 0 ? (
            <p className="mt-2 text-[13px] text-ok">一切正常：没有发现需要处理的线报。</p>
          ) : (
            <div className="mt-3 space-y-4 text-[13px]">
              {timedNoExpiry.length > 0 && (
                <div>
                  <p className="font-medium text-warn">
                    限时但没填截止时间（{timedNoExpiry.length} 条）
                  </p>
                  <ul className="mt-1 space-y-1 text-ink-2">
                    {timedNoExpiry.map((p) => (
                      <li key={p.id}>
                        · <Link href={`/admin/posts/${p.id}`} className="hover:text-brand-dark">{p.title}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {staleManual.length > 0 && (
                <div>
                  <p className="font-medium text-warn">
                    长期 / 一次性超过 30 天未确认是否失效（{staleManual.length} 条）
                  </p>
                  <ul className="mt-1 space-y-1 text-ink-2">
                    {staleManual.map((p) => (
                      <li key={p.id}>
                        · <Link href={`/admin/posts/${p.id}`} className="hover:text-brand-dark">{p.title}</Link>
                        <span className="ml-2 text-[12px] text-ink-3">
                          {p.validity === "longterm" ? "长期" : "一次性"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {dupGroups.length > 0 && (
                <div>
                  <p className="font-medium text-warn">链接重复的线报（{dupGroups.length} 组）</p>
                  <ul className="mt-1 space-y-1 text-ink-2">
                    {dupGroups.map(([url, list]) => (
                      <li key={url}>
                        · <span className="font-mono text-[12px] text-ink-3">{url}</span>
                        <span className="ml-2">
                          {list.map((p) => (
                            <Link
                              key={p.id}
                              href={`/admin/posts/${p.id}`}
                              className="mr-2 hover:text-brand-dark"
                            >
                              #{p.id}
                            </Link>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
