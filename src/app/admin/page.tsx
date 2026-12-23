import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import Link from "next/link";
import { connection } from "next/server";
import { and, desc, eq, gt, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { categories, feedbacks, posts, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { AdminNav } from "./admin-nav";
import { PendingTable, type PendingItem } from "./pending-table";
import { PendingPoller } from "./pending-poller";
import { normalizeUrl, similarTitle } from "@/lib/normalize";

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminContent />
    </Suspense>
  );
}

const VALIDITY_LABEL: Record<string, string> = {
  timed: "限时",
  longterm: "长期",
  oneshot: "一次性",
};

async function AdminContent() {
  await connection();
  await requireSession();

  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 3600 * 1000);
  const todayStart = new Date(
    `${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(now)}T00:00:00+08:00`,
  );

  const [pending, approvedToday, rejectedToday, expiring, manualActive, pendingFeedbacks, existingPosts] =
    await Promise.all([
      db
        .select({
          id: submissions.id,
          title: submissions.title,
          content: submissions.content,
          url: submissions.url,
          nickname: submissions.nickname,
          contact: submissions.contact,
          createdAt: submissions.createdAt,
          ip: submissions.ip,
          validity: submissions.validity,
          categoryName: categories.name,
        })
        .from(submissions)
        .innerJoin(categories, eq(submissions.categoryId, categories.id))
        .where(eq(submissions.status, "pending"))
        .orderBy(desc(submissions.createdAt)),
      db
        .select({ id: submissions.id })
        .from(submissions)
        .where(and(eq(submissions.status, "approved"), gte(submissions.reviewedAt, todayStart))),
      db
        .select({ id: submissions.id })
        .from(submissions)
        .where(and(eq(submissions.status, "rejected"), gte(submissions.reviewedAt, todayStart))),
      db
        .select({
          id: posts.id,
          title: posts.title,
          expiresAt: posts.expiresAt,
          categoryName: categories.name,
        })
        .from(posts)
        .innerJoin(categories, eq(posts.categoryId, categories.id))
        .where(
          and(
            eq(posts.isDisabled, false),
            eq(posts.validity, "timed"),
            isNull(posts.endedAt),
            gt(posts.expiresAt, now),
            lte(posts.expiresAt, soon),
          ),
        )
        .orderBy(posts.expiresAt),
      db
        .select({ id: posts.id })
        .from(posts)
        .where(
          and(
            eq(posts.isDisabled, false),
            isNull(posts.endedAt),
            eq(posts.validity, "longterm"),
          ),
        ),
      db
        .select({ id: feedbacks.id })
        .from(feedbacks)
        .where(eq(feedbacks.status, "pending")),
      db
        .select({ id: posts.id, title: posts.title, url: posts.url })
        .from(posts)
        .where(isNull(posts.deletedAt)),
    ]);

  const items: PendingItem[] = pending.map((s) => {
    let host = s.url;
    try {
      host = new URL(s.url).hostname;
    } catch {}
    const target = normalizeUrl(s.url);
    let dupReason = "";
    const samePost = existingPosts.find((p) => normalizeUrl(p.url) === target);
    if (samePost) dupReason = `与已收录线报 #${samePost.id} 链接相同`;
    if (!dupReason) {
      const samePending = pending.find(
        (o) => o.id !== s.id && normalizeUrl(o.url) === target,
      );
      if (samePending) dupReason = `与待审提交 #${samePending.id} 链接相同`;
    }
    if (!dupReason) {
      const similarPost = existingPosts.find((p) => similarTitle(p.title, s.title));
      if (similarPost) dupReason = `标题与已收录线报 #${similarPost.id} 相似`;
    }
    if (!dupReason) {
      const similarPending = pending.find(
        (o) => o.id !== s.id && similarTitle(o.title, s.title),
      );
      if (similarPending) dupReason = `标题与待审提交 #${similarPending.id} 相似`;
    }
    return {
      id: s.id,
      title: s.title,
      content: s.content,
      url: s.url,
      host,
      nickname: s.nickname,
      contact: s.contact,
      createdAtLabel: s.createdAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" }),
      ip: s.ip,
      categoryName: s.categoryName,
      validityLabel: VALIDITY_LABEL[s.validity] ?? "限时",
      dupReason: dupReason || undefined,
    };
  });

  return (
    <>
      <AdminNav active="pending" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif text-[22px] font-bold">待审队列</h1>
          <p className="text-[13px] tabular-nums text-ink-2">
            待审 <b className="font-semibold text-ink">{pending.length}</b>
            <span className="mx-2 text-ink-4">·</span>
            今日通过 <b className="font-semibold text-ok">{approvedToday.length}</b>
            <span className="mx-2 text-ink-4">·</span>
            今日驳回 <b className="font-semibold text-ink-2">{rejectedToday.length}</b>
          </p>
        </div>

        <PendingPoller initialCount={pending.length} />

        {pending.length === 0 ? (
          <div className="mt-6 border border-dashed border-ink/25 px-4 py-12 text-center">
            <p className="font-serif text-[17px] font-bold text-ink-2">没有待审的提交</p>
            <p className="mt-1.5 text-[13px] text-ink-3">
              网友提交后会出现在这里；也可以直接{" "}
              <Link href="/admin/posts/new" className="font-medium text-brand hover:text-brand-dark">
                新建一条线报
              </Link>
              。
            </p>
          </div>
        ) : (
          <PendingTable items={items} />
        )}

        {/* 到期提醒 */}
        <section className="mt-8 border-t border-line-strong pt-5" aria-labelledby="expiring-title">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="expiring-title" className="font-serif text-[18px] font-bold">
              到期提醒
            </h2>
            <p className="text-[12px] text-ink-3">
              长期有效进行中 {manualActive.length} 条 ·{" "}
              <Link href="/admin/posts?view=manual" className="text-brand hover:text-brand-dark">
                查看
              </Link>
            </p>
          </div>
          {expiring.length === 0 ? (
            <p className="mt-2 text-[13px] text-ink-3">24 小时内没有限时线报到期。</p>
          ) : (
            <ul className="mt-2 border-t border-line">
              {expiring.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5 text-[13px]"
                >
                  <span className="min-w-0">
                    <span className="tag mr-2">{p.categoryName}</span>
                    <Link href={`/admin/posts/${p.id}`} className="hover:text-brand-dark">
                      {p.title}
                    </Link>
                  </span>
                  <span className="font-mono text-[12px] tabular-nums text-warn">
                    {p.expiresAt?.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })} 到期
                  </span>
                </li>
              ))}
            </ul>
          )}
          {pendingFeedbacks.length > 0 && (
            <p className="mt-3 text-[13px] text-ink-2">
              有 <b className="text-ink">{pendingFeedbacks.length}</b> 条纠错反馈待处理，
              <Link href="/admin/feedbacks" className="text-brand hover:text-brand-dark">
                去查看
              </Link>
            </p>
          )}
        </section>
      </main>
    </>
  );
}
