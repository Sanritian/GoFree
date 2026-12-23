import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { AdminNav } from "../admin-nav";
import { PlusIcon } from "@/components/icons";
import { AdminSkeleton } from "@/components/skeleton";
import { PostsTable, type PostRowView } from "./posts-table";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const VIEWS = [
  { key: "all", label: "全部" },
  { key: "drafts", label: "草稿 / 定时" },
  { key: "expiring", label: "24h 内到期" },
  { key: "manual", label: "长期 / 一次性" },
  { key: "expired", label: "已失效" },
  { key: "disabled", label: "已下线" },
  { key: "trash", label: "回收站" },
] as const;

export default function AdminPostsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminPostsContent searchParams={searchParams} />
    </Suspense>
  );
}

function first(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" ? s.trim() : "";
}

async function AdminPostsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireSession();
  const sp = await searchParams;
  const viewRaw = first(sp.view);
  const view = VIEWS.some((v) => v.key === viewRaw) ? viewRaw : "all";
  const q = first(sp.q).toLowerCase();
  const cat = first(sp.cat);
  const source = first(sp.source);
  const imported = first(sp.imported);
  const skipped = first(sp.skipped);

  const [allRows, cats] = await Promise.all([
    db
      .select({
        id: posts.id,
        title: posts.title,
        content: posts.content,
        source: posts.source,
        validity: posts.validity,
        isFeatured: posts.isFeatured,
        isDisabled: posts.isDisabled,
        isDraft: posts.isDraft,
        deletedAt: posts.deletedAt,
        vendor: posts.vendor,
        value: posts.value,
        stockStatus: posts.stockStatus,
        verifiedAt: posts.verifiedAt,
        publishedAt: posts.publishedAt,
        isExpiredSql: sql<number>`case when ${posts.endedAt} is not null or (${posts.validity} = 'timed' and ${posts.expiresAt} is not null and ${posts.expiresAt} <= unixepoch()) then 1 else 0 end`,
        expiringSoonSql: sql<number>`case when ${posts.validity} = 'timed' and ${posts.endedAt} is null and ${posts.expiresAt} is not null and ${posts.expiresAt} > unixepoch() and ${posts.expiresAt} <= unixepoch() + 86400 then 1 else 0 end`,
        scheduledSql: sql<number>`case when ${posts.isDraft} = 0 and ${posts.publishedAt} > unixepoch() then 1 else 0 end`,
        categoryId: posts.categoryId,
        categoryName: categories.name,
      })
      .from(posts)
      .innerJoin(categories, eq(posts.categoryId, categories.id))
      .orderBy(desc(posts.publishedAt)),
    db
      .select({ id: categories.id, name: categories.name, slug: categories.slug })
      .from(categories)
      .orderBy(categories.sortOrder),
  ]);

  type Row = PostRowView & { _content: string; _expiringSoon: boolean };
  const mapped: Row[] = allRows.map((p) => {
    const deleted = p.deletedAt !== null;
    const expired = Boolean(p.isExpiredSql);
    const scheduled = Boolean(p.scheduledSql);
    return {
      id: p.id,
      title: p.title,
      source: p.source === "community" ? "community" : "official",
      validity: p.validity,
      isFeatured: p.isFeatured,
      isDisabled: p.isDisabled,
      isDraft: p.isDraft,
      deleted,
      scheduled,
      publishedAtLabel: p.publishedAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" }),
      isExpired: expired,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      vendor: p.vendor,
      value: p.value,
      stockStatus: p.stockStatus,
      verifiedAtLabel: p.verifiedAt
        ? p.verifiedAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })
        : "",
      // 仅用于筛选
      _content: p.content,
      _expiringSoon: Boolean(p.expiringSoonSql),
    };
  });

  const rows = mapped.filter((p) => {
    if (view === "trash") {
      if (!p.deleted) return false;
    } else {
      if (p.deleted) return false;
      if (view === "drafts" && !(p.isDraft || p.scheduled)) return false;
      if (view === "expiring" && !(p._expiringSoon && !p.isDisabled)) return false;
      if (view === "manual" && !(p.validity !== "timed" && !p.isDisabled)) return false;
      if (view === "expired" && !(p.isExpired && !p.isDisabled)) return false;
      if (view === "disabled" && !p.isDisabled) return false;
    }
    if (cat && String(p.categoryId) !== cat) return false;
    if (source && p.source !== source) return false;
    if (q && !(`${p.title} ${p._content}`.toLowerCase().includes(q))) return false;
    return true;
  });

  const buildHref = (nextView: string) => {
    const params = new URLSearchParams();
    if (nextView !== "all") params.set("view", nextView);
    if (q) params.set("q", q);
    if (cat) params.set("cat", cat);
    if (source) params.set("source", source);
    const qs = params.toString();
    return qs ? `/admin/posts?${qs}` : "/admin/posts";
  };

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif text-[22px] font-bold">
            线报管理{" "}
            <span className="text-[14px] font-normal text-ink-3">
              共 {allRows.filter((p) => p.deletedAt === null).length} 条
              {allRows.some((p) => p.deletedAt !== null) ? ` · 回收站 ${allRows.filter((p) => p.deletedAt !== null).length} 条` : ""}
            </span>
          </h1>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/posts/import"
              className="inline-flex h-9 items-center border border-ink/30 px-3 text-[13px] transition-colors hover:border-ink"
            >
              CSV 导入
            </Link>
            <Link href="/admin/posts/new" className="btn-primary h-9 px-4 text-[13px]">
              <PlusIcon className="h-4 w-4" />
              新建线报
            </Link>
          </div>
        </div>

        {imported !== "" && (
          <p className="mt-3 border border-ok/25 bg-ok-soft px-3 py-2 text-[13px] text-ok">
            导入完成：成功 {imported} 条，跳过 {skipped || 0} 条（缺少标题/链接或分类不存在）。
          </p>
        )}

        {/* 搜索与筛选 */}
        <form action="/admin/posts" method="get" className="mt-4 flex flex-wrap items-center gap-2">
          {view !== "all" && <input type="hidden" name="view" value={view} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="搜索标题或正文"
            aria-label="搜索线报"
            className="field h-9 w-56"
          />
          <select name="cat" defaultValue={cat} aria-label="按分类筛选" className="field h-9 w-32">
            <option value="">全部分类</option>
            {cats.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="source" defaultValue={source} aria-label="按来源筛选" className="field h-9 w-32">
            <option value="">全部来源</option>
            <option value="official">官方</option>
            <option value="community">网友提交</option>
          </select>
          <button type="submit" className="h-9 border border-ink/30 px-4 text-[13px] transition-colors hover:border-ink">
            筛选
          </button>
          {(q || cat || source) && (
            <Link href={view === "all" ? "/admin/posts" : `/admin/posts?view=${view}`} className="text-[13px] text-ink-3 hover:text-ink">
              清除
            </Link>
          )}
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-[13px]">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={buildHref(v.key)}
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

        <PostsTable rows={rows} categories={cats.map((c) => ({ id: c.id, name: c.name }))} view={view} />

        <p className="mt-3 text-[12px] text-ink-3">
          「标记失效」：一次性 / 长期线报结束时使用，前台原位弱化保留存档；「下线」：前台完全不展示；「删除」：移入回收站，可恢复或彻底删除。
        </p>
      </main>
    </>
  );
}
