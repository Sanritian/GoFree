import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { PlusIcon } from "@/components/icons";

export function AdminNav({ active }: { active: "pending" | "posts" | "categories" }) {
  return (
    <header className="border-b border-line-strong bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-5">
          <Link href="/admin" className="flex items-center gap-2.5" aria-label="审核后台">
            <span className="h-5 w-2 bg-brand" aria-hidden="true" />
            <span className="font-serif text-[18px] font-bold tracking-[0.1em]">
              审核后台
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-[14px]">
            <Link
              href="/admin"
              className={`inline-flex h-8 items-center border-b-2 ${
                active === "pending"
                  ? "border-brand font-semibold text-ink"
                  : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              待审队列
            </Link>
            <Link
              href="/admin/posts"
              className={`inline-flex h-8 items-center border-b-2 ${
                active === "posts"
                  ? "border-brand font-semibold text-ink"
                  : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              线报管理
            </Link>
            <Link
              href="/admin/categories"
              className={`inline-flex h-8 items-center border-b-2 ${
                active === "categories"
                  ? "border-brand font-semibold text-ink"
                  : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              分类管理
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="text-[13px] text-ink-3 hover:text-ink">
            查看前台
          </Link>
          <Link
            href="/admin/posts/new"
            className="btn-primary h-9 px-3 text-[13px]"
          >
            <PlusIcon className="h-4 w-4" />
            新建线报
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="h-9 border border-ink/30 px-3 text-[13px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
            >
              退出
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
