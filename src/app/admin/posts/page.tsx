import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { deletePost, setPostDisabled } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";

export default function AdminPostsPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">加载中…</p>}>
      <AdminPostsContent />
    </Suspense>
  );
}

async function AdminPostsContent() {
  await connection();
  await requireSession();

  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      url: posts.url,
      source: posts.source,
      isFeatured: posts.isFeatured,
      isDisabled: posts.isDisabled,
      publishedAt: posts.publishedAt,
      isExpired: sql<number>`case when ${posts.expiresAt} is not null and ${posts.expiresAt} <= unixepoch() then 1 else 0 end`,
      categoryName: categories.name,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .orderBy(desc(posts.publishedAt));

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-lg font-bold">已发布线报（{rows.length}）</h1>
        <div className="mt-4 overflow-x-auto border border-neutral-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
              <tr>
                <th className="px-3 py-2 font-medium">发布时间</th>
                <th className="px-3 py-2 font-medium">标题</th>
                <th className="px-3 py-2 font-medium">分类</th>
                <th className="px-3 py-2 font-medium">状态</th>
                <th className="px-3 py-2 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const expired = Boolean(p.isExpired);
                const toggle = setPostDisabled.bind(null, p.id, !p.isDisabled);
                const remove = deletePost.bind(null, p.id);
                return (
                  <tr key={p.id} className="border-b border-neutral-100 align-top">
                    <td className="whitespace-nowrap px-3 py-2 text-neutral-500">
                      {p.publishedAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-medium">{p.title}</p>
                      <p className="text-xs text-neutral-500">
                        {p.source === "official" ? "官方" : "网友提交"}
                        {p.isFeatured ? " · 精选" : ""}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{p.categoryName}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs">
                      {p.isDisabled ? (
                        <span className="text-neutral-500">已下线</span>
                      ) : expired ? (
                        <span className="text-neutral-500">已过期</span>
                      ) : (
                        <span className="text-green-700">展示中</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/posts/${p.id}`}
                          className="rounded border border-neutral-300 px-2.5 py-1 text-xs"
                        >
                          编辑
                        </Link>
                        <form action={toggle}>
                          <button
                            type="submit"
                            className="rounded border border-neutral-300 px-2.5 py-1 text-xs"
                          >
                            {p.isDisabled ? "恢复" : "下线"}
                          </button>
                        </form>
                        <form action={remove}>
                          <button
                            type="submit"
                            className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-700"
                          >
                            删除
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
      </main>
    </>
  );
}
