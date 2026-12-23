import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { updatePost } from "@/app/actions/admin";
import { AdminNav } from "../../admin-nav";
import { PostForm } from "../../post-form";

export default function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <EditPostContent params={params} />
    </Suspense>
  );
}

async function EditPostContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireSession();
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId)) notFound();

  const [rows, categories] = await Promise.all([
    db.select().from(posts).where(eq(posts.id, postId)).limit(1),
    getCategories(),
  ]);
  const post = rows[0];
  if (!post) notFound();

  const action = updatePost.bind(null, postId);

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link href="/admin/posts" className="text-[13px] text-ink-3 hover:text-ink">
          ← 返回线报管理
        </Link>
        <h1 className="mt-2 font-serif text-[22px] font-bold">编辑线报</h1>
        <div className="mt-5 border border-line-strong bg-surface px-4 py-5 sm:px-6">
          <PostForm
            categories={categories}
            action={action}
            submitLabel="保存修改"
            cancelHref="/admin/posts"
            defaults={{
              title: post.title,
              summary: post.summary ?? "",
              content: post.content,
              url: post.url,
              categoryId: post.categoryId,
              validity: post.validity,
              expiresAt: post.expiresAt,
              publishedAt: post.publishedAt,
              isFeatured: post.isFeatured,
              isDraft: post.isDraft,
              vendor: post.vendor,
              offerType: post.offerType,
              region: post.region,
              requirements: post.requirements ? post.requirements.split(",").filter(Boolean) : [],
              value: post.value,
              code: post.code,
              riskNote: post.riskNote,
              tags: post.tags,
              stockStatus: post.stockStatus,
              trustLevel: post.trustLevel,
              hasReferral: post.hasReferral,
              suffix: post.suffix,
              renewalPrice: post.renewalPrice,
            }}
          />
        </div>
      </main>
    </>
  );
}
