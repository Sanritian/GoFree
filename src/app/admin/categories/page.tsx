import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import { connection } from "next/server";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts, submissions } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";
import { ActionForm } from "@/components/action-form";

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminCategoriesContent />
    </Suspense>
  );
}

async function AdminCategoriesContent() {
  await connection();
  await requireSession();

  const [rows, postCounts, subCounts] = await Promise.all([
    db
      .select({
        id: categories.id,
        slug: categories.slug,
        name: categories.name,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id)),
    db
      .select({ categoryId: posts.categoryId, count: sql<number>`count(*)` })
      .from(posts)
      .groupBy(posts.categoryId),
    db
      .select({ categoryId: submissions.categoryId, count: sql<number>`count(*)` })
      .from(submissions)
      .groupBy(submissions.categoryId),
  ]);

  const postMap = new Map(postCounts.map((r) => [r.categoryId, Number(r.count)]));
  const subMap = new Map(subCounts.map((r) => [r.categoryId, Number(r.count)]));

  return (
    <>
      <AdminNav active="categories" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">
          分类管理{" "}
          <span className="text-[14px] font-normal text-ink-3">共 {rows.length} 个</span>
        </h1>
        <p className="mt-1 text-[13px] text-ink-3">
          分类会显示在首页 Tab、提交页下拉和后台筛选中；排序数字越小越靠前。仍被线报或提交引用的分类不能删除。
        </p>

        <section className="mt-5 border border-line-strong bg-surface px-4 py-4 sm:px-5">
          <h2 className="text-[14px] font-semibold">新增分类</h2>
          <ActionForm
            action={createCategory}
            message="已添加分类（如名称或 slug 重复则不会保存）"
            className="mt-3 flex flex-wrap items-end gap-3"
          >
            <div>
              <label htmlFor="new-name" className="block text-[12px] text-ink-2">
                名称
              </label>
              <input
                id="new-name"
                name="name"
                required
                maxLength={20}
                placeholder="如：影音会员"
                className="field mt-1 w-40"
              />
            </div>
            <div>
              <label htmlFor="new-slug" className="block text-[12px] text-ink-2">
                slug（小写字母/数字/连字符）
              </label>
              <input
                id="new-slug"
                name="slug"
                required
                maxLength={30}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="如：media"
                className="field mt-1 w-44 font-mono"
              />
            </div>
            <div>
              <label htmlFor="new-sort" className="block text-[12px] text-ink-2">
                排序
              </label>
              <input
                id="new-sort"
                name="sortOrder"
                type="number"
                defaultValue={rows.length + 1}
                className="field mt-1 w-20"
              />
            </div>
            <button type="submit" className="btn-primary h-10 px-5 text-[13px]">
              添加分类
            </button>
          </ActionForm>
          <p className="mt-2 text-[12px] text-ink-3">
            名称或 slug 与已有分类重复时不会保存。
          </p>
        </section>

        <div className="mt-5 overflow-x-auto border border-line-strong bg-surface">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
              <tr>
                <th className="px-3 py-2.5 font-medium">名称</th>
                <th className="px-3 py-2.5 font-medium">slug</th>
                <th className="px-3 py-2.5 font-medium">排序</th>
                <th className="px-3 py-2.5 font-medium">使用情况</th>
                <th className="px-3 py-2.5 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const postCount = postMap.get(c.id) ?? 0;
                const subCount = subMap.get(c.id) ?? 0;
                const inUse = postCount + subCount > 0;
                const save = updateCategory.bind(null, c.id);
                const remove = deleteCategory.bind(null, c.id);
                return (
                  <tr key={c.id} className="border-b border-line align-middle last:border-b-0">
                    <td className="px-3 py-2.5">
                      <ActionForm
                        action={save}
                        message="已保存（如名称或 slug 重复则不会保存）"
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input
                          name="name"
                          required
                          maxLength={20}
                          defaultValue={c.name}
                          aria-label={`${c.name} 的名称`}
                          className="field h-9 w-32"
                        />
                        <input
                          name="slug"
                          required
                          maxLength={30}
                          pattern="[a-z0-9]+(-[a-z0-9]+)*"
                          defaultValue={c.slug}
                          aria-label={`${c.name} 的 slug`}
                          className="field h-9 w-36 font-mono"
                        />
                        <input
                          name="sortOrder"
                          type="number"
                          defaultValue={c.sortOrder}
                          aria-label={`${c.name} 的排序`}
                          className="field h-9 w-16"
                        />
                        <button
                          type="submit"
                          className="h-9 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink"
                        >
                          保存
                        </button>
                      </ActionForm>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[12px] text-ink-3">
                      /?c={c.slug}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-ink-2">{c.sortOrder}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-[12px] text-ink-2">
                      线报 {postCount} · 提交 {subCount}
                    </td>
                    <td className="px-3 py-2.5">
                      <ActionForm
                        action={remove}
                        confirm={`确定删除分类「${c.name}」？`}
                        message="已删除"
                      >
                        <button
                          type="submit"
                          disabled={inUse}
                          title={inUse ? "仍被线报或提交引用，不能删除" : "删除分类"}
                          className="h-9 border border-brand/40 px-3 text-[12px] text-brand-dark transition-colors hover:border-brand disabled:cursor-not-allowed disabled:border-line disabled:text-ink-4"
                        >
                          删除
                        </button>
                      </ActionForm>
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
