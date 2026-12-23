import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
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
    <Suspense fallback={<AdminSkeleton />}>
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
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link href="/admin" className="text-[13px] text-ink-3 hover:text-ink">
          ← 返回待审队列
        </Link>
        <h1 className="mt-2 font-serif text-[22px] font-bold">编辑后通过</h1>
        {sub.status !== "pending" && (
          <p className="mt-2 border border-warn/30 bg-warn-soft px-3 py-2 text-[13px] text-warn">
            这条提交已被处理（状态：{sub.status}），保存不会生效。
          </p>
        )}
        <div className="mt-5 border border-line-strong bg-surface px-4 py-5 sm:px-6">
          <PostForm
            categories={categories}
            action={action}
            submitLabel="保存并发布"
            cancelHref="/admin"
            defaults={{
              title: sub.title,
              summary: "",
              content: sub.content,
              url: sub.url,
              categoryId: sub.categoryId,
              validity: sub.validity,
              expiresAt: null,
              publishedAt: null,
              isFeatured: false,
              isDraft: false,
              vendor: sub.vendor,
              offerType: sub.offerType,
              region: sub.region,
              requirements: sub.requirements ? sub.requirements.split(",").filter(Boolean) : [],
              value: sub.value,
              code: sub.code,
              riskNote: sub.riskNote,
              tags: sub.tags,
              stockStatus: "available",
              trustLevel: null,
              hasReferral: sub.hasReferral,
              suffix: sub.suffix,
              renewalPrice: sub.renewalPrice,
            }}
            source="community"
            extra={
              <div className="border border-line bg-paper px-3 py-2.5 text-[12px] leading-[1.7] text-ink-2">
                <p>提交人：{sub.nickname ?? "匿名网友"}</p>
                {sub.contact && <p>联系方式：{sub.contact}</p>}
                <p className="font-mono text-ink-3">IP：{sub.ip}</p>
              </div>
            }
          />
        </div>
      </main>
    </>
  );
}
