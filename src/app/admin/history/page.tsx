import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { categories, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { reopenSubmission } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";
import { ActionForm } from "@/components/action-form";

export default function AdminHistoryPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminHistoryContent />
    </Suspense>
  );
}

async function AdminHistoryContent() {
  await connection();
  await requireSession();

  const rows = await db
    .select({
      id: submissions.id,
      title: submissions.title,
      url: submissions.url,
      nickname: submissions.nickname,
      status: submissions.status,
      reviewerNote: submissions.reviewerNote,
      postId: submissions.postId,
      createdAt: submissions.createdAt,
      reviewedAt: submissions.reviewedAt,
      categoryName: categories.name,
    })
    .from(submissions)
    .innerJoin(categories, eq(submissions.categoryId, categories.id))
    .where(inArray(submissions.status, ["approved", "rejected"]))
    .orderBy(desc(submissions.reviewedAt))
    .limit(200);

  return (
    <>
      <AdminNav active="history" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">
          审核历史{" "}
          <span className="text-[14px] font-normal text-ink-3">最近 {rows.length} 条</span>
        </h1>
        <p className="mt-1 text-[13px] text-ink-3">
          已通过 / 已驳回的提交记录。误操作可点「恢复待审」：已通过的会同时把生成的线报移入回收站，回到待审队列重新处理。
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
          <a
            href="/admin/export?format=csv&type=submissions"
            className="text-brand hover:text-brand-dark"
          >
            导出提交记录 CSV
          </a>
          <a href="/admin/export?format=json" className="text-brand hover:text-brand-dark">
            导出全部 JSON（含提交与反馈）
          </a>
        </div>

        {rows.length === 0 ? (
          <p className="mt-6 text-[13px] text-ink-3">还没有审核记录。</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-line-strong bg-surface">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
                <tr>
                  <th className="px-3 py-2.5 font-medium">审核时间</th>
                  <th className="px-3 py-2.5 font-medium">标题</th>
                  <th className="px-3 py-2.5 font-medium">分类</th>
                  <th className="px-3 py-2.5 font-medium">结果</th>
                  <th className="px-3 py-2.5 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const reopen = reopenSubmission.bind(null, s.id);
                  return (
                    <tr key={s.id} className="border-b border-line align-top last:border-b-0">
                      <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-ink-3">
                        {s.reviewedAt
                          ? s.reviewedAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })
                          : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium leading-[1.5]">{s.title}</p>
                        <p className="mt-0.5 text-[12px] text-ink-3">
                          {s.nickname ?? "匿名网友"} · {s.url}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className="tag">{s.categoryName}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[12px]">
                        {s.status === "approved" ? (
                          <span className="status text-ok">已通过</span>
                        ) : (
                          <span className="status text-dead">已驳回</span>
                        )}
                        {s.status === "rejected" && s.reviewerNote && (
                          <div className="mt-1 text-ink-3">理由：{s.reviewerNote}</div>
                        )}
                        {s.status === "approved" && s.postId && (
                          <div className="mt-1">
                            <Link
                              href={`/admin/posts/${s.postId}`}
                              className="text-brand hover:text-brand-dark"
                            >
                              查看线报 #{s.postId}
                            </Link>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <ActionForm
                          action={reopen}
                          confirm={
                            s.status === "approved"
                              ? "恢复待审会同时删除已发布的线报，确定继续？"
                              : "确定把这条提交恢复为待审？"
                          }
                          message="已恢复到待审队列"
                        >
                          <button
                            type="submit"
                            className="h-8 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink"
                          >
                            恢复待审
                          </button>
                        </ActionForm>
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
