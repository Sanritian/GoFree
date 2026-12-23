import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { categories, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { approveSubmission, rejectSubmissionForm } from "@/app/actions/admin";
import { AdminNav } from "./admin-nav";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6 text-[13px] text-ink-3">加载中…</p>}>
      <AdminContent />
    </Suspense>
  );
}

const REJECT_REASONS = ["链接不安全", "不是优惠", "重复", "信息不足"];
const VALIDITY_LABEL: Record<string, string> = {
  timed: "限时",
  longterm: "长期",
  oneshot: "一次性",
};

async function AdminContent() {
  await connection();
  await requireSession();

  const todayStart = new Date(
    `${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date())}T00:00:00+08:00`,
  );

  const [pending, approvedToday, rejectedToday] = await Promise.all([
    db
      .select({
        id: submissions.id,
        title: submissions.title,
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
  ]);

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
          <div className="mt-4 overflow-x-auto border border-line-strong bg-surface">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
                <tr>
                  <th className="px-3 py-2.5 font-medium">提交时间</th>
                  <th className="px-3 py-2.5 font-medium">标题 / 链接</th>
                  <th className="px-3 py-2.5 font-medium">分类</th>
                  <th className="px-3 py-2.5 font-medium">提交人</th>
                  <th className="px-3 py-2.5 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((s) => {
                  let host = s.url;
                  try {
                    host = new URL(s.url).hostname;
                  } catch {}
                  const approve = approveSubmission.bind(null, s.id);
                  const reject = rejectSubmissionForm.bind(null, s.id);
                  return (
                    <tr key={s.id} className="border-b border-line align-top last:border-b-0">
                      <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-ink-3">
                        {s.createdAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium leading-[1.5]">{s.title}</p>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="mt-0.5 inline-block font-mono text-[12px] text-brand hover:text-brand-dark"
                        >
                          https://{host} ↗
                        </a>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className="tag">{s.categoryName}</span>{" "}
                        <span className="tag">{VALIDITY_LABEL[s.validity] ?? "限时"}</span>
                      </td>
                      <td className="px-3 py-3 text-[12px] text-ink-2">
                        <div>{s.nickname ?? "匿名网友"}</div>
                        {s.contact && <div>{s.contact}</div>}
                        <div className="font-mono text-ink-3">{s.ip}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <form action={approve}>
                            <button type="submit" className="btn-primary h-8 px-3 text-[12px]">
                              通过
                            </button>
                          </form>
                          <Link
                            href={`/admin/submissions/${s.id}`}
                            className="inline-flex h-8 items-center border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink"
                          >
                            编辑后通过
                          </Link>
                          <form action={reject} className="flex items-center gap-1">
                            <select
                              name="note"
                              defaultValue={REJECT_REASONS[0]}
                              className="h-8 rounded-[2px] border border-line-strong bg-surface px-1.5 text-[12px]"
                              aria-label="驳回理由"
                            >
                              {REJECT_REASONS.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="h-8 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink"
                            >
                              驳回
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
