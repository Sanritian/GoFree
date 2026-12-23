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
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">加载中…</p>}>
      <AdminContent />
    </Suspense>
  );
}

const REJECT_REASONS = ["链接不安全", "不是优惠", "重复", "信息不足"];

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
      <main className="mx-auto max-w-5xl px-4 py-6">
        <p className="text-sm text-neutral-600">
          待审 <b className="text-neutral-900">{pending.length}</b> · 今日通过{" "}
          <b className="text-neutral-900">{approvedToday.length}</b> · 今日驳回{" "}
          <b className="text-neutral-900">{rejectedToday.length}</b>
        </p>

        {pending.length === 0 ? (
          <p className="mt-8 text-sm text-neutral-500">没有待审的提交。</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-neutral-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
                <tr>
                  <th className="px-3 py-2 font-medium">提交时间</th>
                  <th className="px-3 py-2 font-medium">标题 / 链接</th>
                  <th className="px-3 py-2 font-medium">分类</th>
                  <th className="px-3 py-2 font-medium">提交人</th>
                  <th className="px-3 py-2 font-medium">操作</th>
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
                    <tr key={s.id} className="border-b border-neutral-100 align-top">
                      <td className="whitespace-nowrap px-3 py-2 text-neutral-500">
                        {s.createdAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium">{s.title}</p>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="text-xs text-blue-700 hover:underline"
                        >
                          https://{host}
                        </a>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{s.categoryName}</td>
                      <td className="px-3 py-2 text-xs text-neutral-600">
                        <div>{s.nickname ?? "匿名网友"}</div>
                        {s.contact && <div>{s.contact}</div>}
                        <div className="text-neutral-400">{s.ip}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <form action={approve}>
                            <button
                              type="submit"
                              className="rounded bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white"
                            >
                              通过
                            </button>
                          </form>
                          <Link
                            href={`/admin/submissions/${s.id}`}
                            className="rounded border border-neutral-300 px-2.5 py-1 text-xs"
                          >
                            编辑后通过
                          </Link>
                          <form action={reject} className="flex items-center gap-1">
                            <select
                              name="note"
                              defaultValue={REJECT_REASONS[0]}
                              className="rounded border border-neutral-300 px-1.5 py-1 text-xs"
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
                              className="rounded border border-neutral-300 px-2.5 py-1 text-xs"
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
