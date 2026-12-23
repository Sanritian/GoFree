import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import Link from "next/link";
import { connection } from "next/server";
import { requireSession } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { createPost } from "@/app/actions/admin";
import { AdminNav } from "../../admin-nav";
import { PostForm } from "../../post-form";

export default function NewPostPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <NewPostContent />
    </Suspense>
  );
}

async function NewPostContent() {
  await connection();
  await requireSession();
  const categories = await getCategories();

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link href="/admin/posts" className="text-[13px] text-ink-3 hover:text-ink">
          ← 返回线报管理
        </Link>
        <h1 className="mt-2 font-serif text-[22px] font-bold">新建线报</h1>
        <p className="mt-1 text-[13px] text-ink-3">
          发布后立即上线，来源标记为「官方」，并带「已审」戳。
        </p>
        <div className="mt-5 border border-line-strong bg-surface px-4 py-5 sm:px-6">
          <PostForm
            categories={categories}
            action={createPost}
            submitLabel="发布线报"
            cancelHref="/admin/posts"
            defaults={{
              title: "",
              summary: "",
              content: "",
              url: "",
              categoryId: null,
              validity: "timed",
              expiresAt: null,
              publishedAt: null,
              isFeatured: false,
              isDraft: false,
            }}
          />
        </div>
      </main>
    </>
  );
}
