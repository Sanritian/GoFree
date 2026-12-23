import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireSession } from "@/lib/auth";
import { importPostsCsv } from "@/app/actions/admin";
import { AdminNav } from "../../admin-nav";
import { AdminSkeleton } from "@/components/skeleton";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ImportPostsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <ImportContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ImportContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireSession();
  const sp = await searchParams;
  const imported = Array.isArray(sp.imported) ? sp.imported[0] : sp.imported;
  const skipped = Array.isArray(sp.skipped) ? sp.skipped[0] : sp.skipped;
  const error = Array.isArray(sp.error) ? sp.error[0] : sp.error;

  return (
    <>
      <AdminNav active="posts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link href="/admin/posts" className="text-[13px] text-ink-3 hover:text-ink">
          ← 返回线报管理
        </Link>
        <h1 className="mt-2 font-serif text-[22px] font-bold">CSV 批量导入</h1>
        <p className="mt-1 text-[13px] text-ink-3">
          导入的线报来源为「官方」，立即上线（如需草稿/定时请在导入后编辑）。
        </p>

        {imported !== undefined && (
          <p className="mt-3 border border-ok/25 bg-ok-soft px-3 py-2 text-[13px] text-ok">
            导入完成：成功 {imported} 条，跳过 {skipped ?? 0} 条。
          </p>
        )}
        {error && (
          <p className="mt-3 border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark">
            请选择非空的 CSV 文件（至少包含表头和一行数据）。
          </p>
        )}

        <section className="mt-5 border border-line-strong bg-surface px-4 py-5 sm:px-6">
          <h2 className="text-[14px] font-semibold">CSV 格式</h2>
          <p className="mt-1.5 text-[13px] leading-[1.7] text-ink-2">
            第一行为表头，支持以下列（顺序不限，只有 title / url / category 必填）：
          </p>
          <pre className="mt-2 overflow-x-auto border border-line bg-paper px-3 py-2 font-mono text-[12px] leading-[1.7] text-ink-2">
{`title,url,category,summary,content,validity,expiresAt,isFeatured
招行周三羊毛日,https://example.com/a,银行,满100减5,怎么薅\\n1. 打开 App,longterm,,
麦当劳会员日,https://example.com/b,餐饮,,任意消费领汉堡,oneshot,,1`}
          </pre>
          <ul className="mt-2 space-y-1 text-[12px] leading-[1.7] text-ink-3">
            <li>· category 填分类名称或 slug（如「银行」或「bank」），不存在的分类会跳过该行</li>
            <li>· validity 取 timed / longterm / oneshot，留空按 timed 处理；timed 未填 expiresAt 会自动按长期有效</li>
            <li>· expiresAt 格式：2026-12-31 23:59（北京时间）</li>
            <li>· isFeatured 填 1 / true / 是 表示精选</li>
            <li>· 字段含逗号或换行时用双引号包裹</li>
          </ul>
        </section>

        <form
          action={importPostsCsv}
          encType="multipart/form-data"
          className="mt-5 flex flex-wrap items-center gap-3 border border-line-strong bg-surface px-4 py-5 sm:px-6"
        >
          <input
            type="file"
            name="file"
            accept=".csv,text/csv"
            required
            className="text-[13px]"
            aria-label="选择 CSV 文件"
          />
          <button type="submit" className="btn-primary h-10 px-6 text-[14px]">
            开始导入
          </button>
        </form>
      </main>
    </>
  );
}
