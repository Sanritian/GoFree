import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { deletePost, setPostDisabled, setPostEnded } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";
import { PlusIcon } from "@/components/icons";

export default function AdminPostsPage() {
  return (
    <Suspense fallback={<p className="p-6 text-[13px] text-ink-3">加载中…</p>}>
      <AdminPostsContent />
    </Suspense>
  );
}

const VALIDITY_LABEL: Record<string, string> = {
  timed: "限时",
  longterm: "长期",
  oneshot: "一次性",
};

async function AdminPostsContent() {
  await connection();
  await requireSession();

  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      source: posts.source,
      validity: posts.validity,
      isFeatured: posts.isFeatured,
      isDisabled: posts.isDisabled,
      publishedAt: posts.publishedAt,
      endedAt: posts.endedAt,
      isExpired: sql<number>`case when ${posts.endedAt} is not null or (${posts.validity} = 'timed' and ${posts.expiresAt} is not null and ${posts.expiresAt} <= unixepoch()) then 1 else 0 end`,
      categoryName: categories.name,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .orderBy(desc(posts.publishedAt));

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif text-[22px] font-bold">
            线报管理 <span className="text-[14px] font-normal text-ink-3">共 {rows.length} 条</span>
          </h1>
          <Link href="/admin/posts/new" className="btn-primary h-9 px-4 text-[13px]">
            <PlusIcon className="h-4 w-4" />
            新建线报
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto border border-line-strong bg-surface">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
              <tr>
                <th className="px-3 py-2.5 font-medium">发布时间</th>
                <th className="px-3 py-2.5 font-medium">标题</th>
                <th className="px-3 py-2.5 font-medium">分类 / 类型</th>
                <th className="px-3 py-2.5 font-medium">状态</th>
                <th className="px-3 py-2.5 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const expired = Boolean(p.isExpired);
                const isManual = p.validity !== "timed";
                const toggleDisabled = setPostDisabled.bind(null, p.id, !p.isDisabled);
                const toggleEnded = setPostEnded.bind(null, p.id, !p.endedAt);
                const remove = deletePost.bind(null, p.id);
                return (
                  <tr key={p.id} className="border-b border-line align-top last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-ink-3">
                      {p.publishedAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium leading-[1.5]">{p.title}</p>
                      <p className="mt-0.5 text-[12px] text-ink-3">
                        {p.source === "official" ? "官方" : "网友提交"}
                        {p.isFeatured ? " · 精选" : ""}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="tag">{p.categoryName}</span>{" "}
                      <span className="tag">{VALIDITY_LABEL[p.validity] ?? "限时"}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12px]">
                      {p.isDisabled ? (
                        <span className="status text-dead">已下线</span>
                      ) : expired ? (
                        <span className="status text-dead">已失效</span>
                      ) : (
                        <span className="status text-ok">展示中</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/posts/${p.id}`}
                          className="inline-flex h-8 items-center border border-ink/30 px-2.5 text-[12px] transition-colors hover:border-ink"
                        >
                          编辑
                        </Link>
                        {isManual && (
                          <form action={toggleEnded}>
                            <button
                              type="submit"
                              className="h-8 border border-ink/30 px-2.5 text-[12px] transition-colors hover:border-ink"
                            >
                              {p.endedAt ? "恢复有效" : "标记失效"}
                            </button>
                          </form>
                        )}
                        <form action={toggleDisabled}>
                          <button
                            type="submit"
                            className="h-8 border border-ink/30 px-2.5 text-[12px] transition-colors hover:border-ink"
                          >
                            {p.isDisabled ? "恢复上线" : "下线"}
                          </button>
                        </form>
                        <form action={remove}>
                          <button
                            type="submit"
                            className="h-8 border border-brand/40 px-2.5 text-[12px] text-brand-dark transition-colors hover:border-brand"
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
        <p className="mt-3 text-[12px] text-ink-3">
          「标记失效」：一次性 / 长期线报结束时使用，前台原位弱化保留存档；「下线」：前台完全不展示。
        </p>
      </main>
    </>
  );
}
