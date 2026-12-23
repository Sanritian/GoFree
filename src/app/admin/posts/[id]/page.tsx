import { Suspense } from "react";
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
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">加载中…</p>}>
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
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link href="/admin/posts" className="text-sm text-neutral-500 hover:text-neutral-900">
          ← 返回已发布列表
        </Link>
        <h1 className="mt-2 text-lg font-bold">编辑线报</h1>
        <div className="mt-4">
          <PostForm
            categories={categories}
            action={action}
            submitLabel="保存修改"
            defaults={{
              title: post.title,
              summary: post.summary ?? "",
              content: post.content,
              url: post.url,
              categoryId: post.categoryId,
              expiresAt: post.expiresAt,
              isFeatured: post.isFeatured,
            }}
          />
        </div>
      </main>
    </>
  );
}
