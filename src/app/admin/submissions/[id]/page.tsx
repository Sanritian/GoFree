import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { approveWithEdits } from "@/app/actions/admin";
import { AdminNav } from "../../admin-nav";
import { PostForm } from "../../post-form";

export default function EditSubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">加载中…</p>}>
      <EditSubmissionContent params={params} />
    </Suspense>
  );
}

async function EditSubmissionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  await requireSession();
  const { id } = await params;
  const subId = Number(id);
  if (!Number.isInteger(subId)) notFound();

  const [rows, categories] = await Promise.all([
    db.select().from(submissions).where(eq(submissions.id, subId)).limit(1),
    getCategories(),
  ]);
  const sub = rows[0];
  if (!sub) notFound();

  const action = approveWithEdits.bind(null, subId);

  return (
    <>
      <AdminNav active="pending" />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/admin" className="text-sm text-neutral-500 hover:text-neutral-900">
          ← 返回待审队列
        </Link>
        <h1 className="mt-2 text-lg font-bold">编辑后通过</h1>
        {sub.status !== "pending" && (
          <p className="mt-2 text-sm text-amber-700">
            这条提交已被处理（状态：{sub.status}），保存不会生效。
          </p>
        )}
        <div className="mt-4">
          <PostForm
            categories={categories}
            action={action}
            submitLabel="保存并发布"
            defaults={{
              title: sub.title,
              summary: "",
              content: sub.content,
              url: sub.url,
              categoryId: sub.categoryId,
              expiresAt: null,
              isFeatured: false,
            }}
            extra={
              <div className="rounded border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
                <p>提交人：{sub.nickname ?? "匿名网友"}</p>
                {sub.contact && <p>联系方式：{sub.contact}</p>}
                <p>IP：{sub.ip}</p>
              </div>
            }
          />
        </div>
      </main>
    </>
  );
}
