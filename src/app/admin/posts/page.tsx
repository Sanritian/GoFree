import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { deletePost, setPostDisabled, setPostEnded } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";
import { PlusIcon } from "@/components/icons";
import { ActionForm } from "@/components/action-form";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const VIEWS = [
  { key: "all", label: "全部" },
  { key: "expiring", label: "24h 内到期" },
  { key: "manual", label: "长期 / 一次性" },
  { key: "expired", label: "已失效" },
  { key: "disabled", label: "已下线" },
] as const;

export default function AdminPostsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminPostsContent searchParams={searchParams} />
    </Suspense>
  );
}

const VALIDITY_LABEL: Record<string, string> = {
  timed: "限时",
  longterm: "长期",
  oneshot: "一次性",
};

async function AdminPostsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireSession();
  const sp = await searchParams;
  const viewRaw = Array.isArray(sp.view) ? sp.view[0] : sp.view;
  const view = VIEWS.some((v) => v.key === viewRaw) ? (viewRaw as string) : "all";

  const allRows = await db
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
      expiringSoon: sql<number>`case when ${posts.validity} = 'timed' and ${posts.endedAt} is null and ${posts.expiresAt} is not null and ${posts.expiresAt} > unixepoch() and ${posts.expiresAt} <= unixepoch() + 86400 then 1 else 0 end`,
      categoryName: categories.name,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .orderBy(desc(posts.publishedAt));

  const rows = allRows.filter((p) => {
    if (view === "expiring") return Boolean(p.expiringSoon) && !p.isDisabled;
    if (view === "manual") return p.validity !== "timed" && !p.isDisabled;
    if (view === "expired") return Boolean(p.isExpired) && !p.isDisabled;
    if (view === "disabled") return p.isDisabled;
    return true;
  });

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif text-[22px] font-bold">
            线报管理 <span className="text-[14px] font-normal text-ink-3">共 {allRows.length} 条</span>
          </h1>
          <Link href="/admin/posts/new" className="btn-primary h-9 px-4 text-[13px]">
            <PlusIcon className="h-4 w-4" />
            新建线报
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-[13px]">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={v.key === "all" ? "/admin/posts" : `/admin/posts?view=${v.key}`}
              className={`inline-flex h-8 items-center border-b-2 ${
                view === v.key
                  ? "border-brand font-semibold text-ink"
                  : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              {v.label}
            </Link>
          ))}
        </div>

        {rows.length === 0 ? (
          <p className="mt-4 border border-dashed border-ink/25 px-4 py-10 text-center text-[13px] text-ink-3">
            这个筛选下没有线报。
          </p>
        ) : (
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
                          <ActionForm
                            action={toggleEnded}
                            message={p.endedAt ? "已恢复有效" : "已标记失效"}
                          >
                            <button
                              type="submit"
                              className="h-8 border border-ink/30 px-2.5 text-[12px] transition-colors hover:border-ink"
                            >
                              {p.endedAt ? "恢复有效" : "标记失效"}
                            </button>
                          </ActionForm>
                        )}
                        <ActionForm
                          action={toggleDisabled}
                          message={p.isDisabled ? "已恢复上线" : "已下线"}
                        >
                          <button
                            type="submit"
                            className="h-8 border border-ink/30 px-2.5 text-[12px] transition-colors hover:border-ink"
                          >
                            {p.isDisabled ? "恢复上线" : "下线"}
                          </button>
                        </ActionForm>
                        <ActionForm
                          action={remove}
                          confirm={`确定删除「${p.title}」？删除后不可恢复。`}
                          message="已删除"
                        >
                          <button
                            type="submit"
                            className="h-8 border border-brand/40 px-2.5 text-[12px] text-brand-dark transition-colors hover:border-brand"
                          >
                            删除
                          </button>
                        </ActionForm>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
        <p className="mt-3 text-[12px] text-ink-3">
          「标记失效」：一次性 / 长期线报结束时使用，前台原位弱化保留存档；「下线」：前台完全不展示。
        </p>
      </main>
    </>
  );
}
