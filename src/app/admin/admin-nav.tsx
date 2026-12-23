import Link from "next/link";
import { logout } from "@/app/actions/auth";

export function AdminNav({ active }: { active: "pending" | "posts" }) {
  return (
    <header className="border-b border-neutral-200 bg-neutral-50">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 text-sm">
        <nav className="flex items-center gap-5">
          <span className="font-semibold">审核后台</span>
          <Link
            href="/admin"
            className={active === "pending" ? "font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-900"}
          >
            待审队列
          </Link>
          <Link
            href="/admin/posts"
            className={active === "posts" ? "font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-900"}
          >
            已发布
          </Link>
          <Link href="/" className="text-neutral-500 hover:text-neutral-900">
            查看前台
          </Link>
        </nav>
        <form action={logout}>
          <button type="submit" className="text-neutral-500 hover:text-neutral-900">
            退出登录
          </button>
        </form>
      </div>
    </header>
  );
}
