import { Suspense } from "react";
import { connection } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { AdminNav } from "../admin-nav";
import { AdminSkeleton } from "@/components/skeleton";

export default function AdminLogsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminLogsContent />
    </Suspense>
  );
}

const ACTION_LABEL: Record<string, string> = {
  create_post: "新建线报",
  create_draft: "新建草稿",
  update_post: "编辑线报",
  publish_post: "上线线报",
  disable_post: "下线线报",
  enable_post: "恢复上线",
  end_post: "标记失效",
  reopen_post: "恢复有效",
  trash_post: "移入回收站",
  restore_post: "恢复线报",
  purge_post: "彻底删除",
  batch_disable: "批量下线",
  batch_enable: "批量恢复上线",
  batch_end: "批量标记失效",
  batch_reopen: "批量恢复有效",
  batch_trash: "批量移入回收站",
  batch_publish: "批量上线",
  batch_category: "批量改分类",
  approve_submission: "通过提交",
  reject_submission: "驳回提交",
  approve_with_edits: "编辑后通过",
  reopen_submission: "恢复待审",
  feedback_handled: "处理纠错",
  feedback_reopen: "恢复纠错",
  feedback_delete: "删除纠错",
  update_settings: "修改站点设置",
  create_category: "新增分类",
  update_category: "修改分类",
  delete_category: "删除分类",
  import_csv: "CSV 导入",
};

const TARGET_LABEL: Record<string, string> = {
  post: "线报",
  submission: "提交",
  feedback: "反馈",
  category: "分类",
  settings: "设置",
};

async function AdminLogsContent() {
  await connection();
  await requireSession();
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200);

  return (
    <>
      <AdminNav active="logs" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">
          操作日志 <span className="text-[14px] font-normal text-ink-3">最近 {rows.length} 条</span>
        </h1>
        {rows.length === 0 ? (
          <p className="mt-6 text-[13px] text-ink-3">还没有操作记录。</p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-line-strong bg-surface">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
                <tr>
                  <th className="px-3 py-2.5 font-medium">时间</th>
                  <th className="px-3 py-2.5 font-medium">操作人</th>
                  <th className="px-3 py-2.5 font-medium">操作</th>
                  <th className="px-3 py-2.5 font-medium">对象</th>
                  <th className="px-3 py-2.5 font-medium">详情</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-line align-top last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-2.5 text-[12px] tabular-nums text-ink-3">
                      {r.createdAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}
                    </td>
                    <td className="px-3 py-2.5">{r.actor}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{ACTION_LABEL[r.action] ?? r.action}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-ink-2">
                      {TARGET_LABEL[r.targetType] ?? r.targetType}
                      {r.targetId ? ` #${r.targetId}` : ""}
                    </td>
                    <td className="px-3 py-2.5 text-ink-2">{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
