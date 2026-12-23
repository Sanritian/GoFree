import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { feedbacks, posts } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { deleteFeedback, setFeedbackHandled } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";
import { ActionForm } from "@/components/action-form";

export default function AdminFeedbacksPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminFeedbacksContent />
    </Suspense>
  );
}

const KIND_LABEL: Record<string, string> = {
  ended: "提前结束",
  broken: "链接失效",
  changed: "规则变了",
  other: "其他",
};

async function AdminFeedbacksContent() {
  await connection();
  await requireSession();

  const rows = await db
    .select({
      id: feedbacks.id,
      postId: feedbacks.postId,
      kind: feedbacks.kind,
      message: feedbacks.message,
      contact: feedbacks.contact,
      ip: feedbacks.ip,
      status: feedbacks.status,
      createdAt: feedbacks.createdAt,
      postTitle: posts.title,
    })
    .from(feedbacks)
    .leftJoin(posts, eq(feedbacks.postId, posts.id))
    .orderBy(desc(feedbacks.createdAt))
    .limit(200);

  const pendingCount = rows.filter((r) => r.status === "pending").length;

  return (
    <>
      <AdminNav active="feedbacks" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif text-[22px] font-bold">
            纠错反馈{" "}
            <span className="text-[14px] font-normal text-ink-3">待处理 {pendingCount} 条</span>
          </h1>
          <a
            href="/admin/export?format=csv&type=feedbacks"
            className="text-[13px] text-brand hover:text-brand-dark"
          >
            导出反馈 CSV
          </a>
        </div>

        {rows.length === 0 ? (
          <p className="mt-6 text-[13px] text-ink-3">还没有收到纠错反馈。</p>
        ) : (
          <div className="mt-4 space-y-3">
            {rows.map((f) => {
              const toggle = setFeedbackHandled.bind(null, f.id, f.status === "pending");
              const remove = deleteFeedback.bind(null, f.id);
              return (
                <article
                  key={f.id}
                  className={`border px-4 py-3 ${
                    f.status === "pending"
                      ? "border-line-strong bg-surface"
                      : "border-line bg-paper text-ink-3"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="tag">{KIND_LABEL[f.kind] ?? "其他"}</span>
                    {f.status === "pending" ? (
                      <span className="status text-warn">待处理</span>
                    ) : (
                      <span className="status text-dead">已处理</span>
                    )}
                    <span className="tabular-nums text-ink-3">
                      {f.createdAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}
                    </span>
                    {f.postId && (
                      <Link
                        href={`/admin/posts/${f.postId}`}
                        className="text-brand hover:text-brand-dark"
                      >
                        相关线报 #{f.postId}
                        {f.postTitle ? `：${f.postTitle}` : ""}
                      </Link>
                    )}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[14px] leading-[1.7]">{f.message}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-3">
                    <span>
                      {f.contact ? `联系方式：${f.contact}` : "未留联系方式"} · IP {f.ip}
                    </span>
                    <div className="flex items-center gap-2">
                      <ActionForm
                        action={toggle}
                        message={f.status === "pending" ? "已标记为已处理" : "已恢复为待处理"}
                      >
                        <button
                          type="submit"
                          className="h-8 border border-ink/30 px-3 text-[12px] text-ink transition-colors hover:border-ink"
                        >
                          {f.status === "pending" ? "标记已处理" : "恢复待处理"}
                        </button>
                      </ActionForm>
                      <ActionForm action={remove} confirm="确定删除这条反馈？" message="已删除">
                        <button
                          type="submit"
                          className="h-8 border border-brand/40 px-3 text-[12px] text-brand-dark transition-colors hover:border-brand"
                        >
                          删除
                        </button>
                      </ActionForm>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
