import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { PlusIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShortcutHelp } from "./shortcut-help";

export type AdminTab =
  | "pending"
  | "posts"
  | "categories"
  | "history"
  | "feedbacks"
  | "stats"
  | "logs"
  | "settings";

const TABS: { key: AdminTab; href: string; label: string }[] = [
  { key: "pending", href: "/admin", label: "待审队列" },
  { key: "posts", href: "/admin/posts", label: "线报管理" },
  { key: "categories", href: "/admin/categories", label: "分类管理" },
  { key: "history", href: "/admin/history", label: "审核历史" },
  { key: "feedbacks", href: "/admin/feedbacks", label: "纠错反馈" },
  { key: "stats", href: "/admin/stats", label: "数据统计" },
  { key: "logs", href: "/admin/logs", label: "操作日志" },
  { key: "settings", href: "/admin/settings", label: "站点设置" },
];

export function AdminNav({ active }: { active: AdminTab }) {
  return (
    <header className="border-b border-line-strong bg-paper/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-5">
            <Link href="/admin" className="flex items-center gap-2.5" aria-label="审核后台">
              <span className="h-5 w-2 bg-brand" aria-hidden="true" />
              <span className="font-serif text-[18px] font-bold tracking-[0.1em]">
                审核后台
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/" className="text-[13px] text-ink-3 hover:text-ink">
                查看前台
              </Link>
              <a href="/admin/export?format=csv" className="text-[13px] text-ink-3 hover:text-ink">
                导出 CSV
              </a>
              <a href="/admin/export?format=json" className="text-[13px] text-ink-3 hover:text-ink">
                导出 JSON
              </a>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ShortcutHelp />
            <ThemeToggle className="h-9 w-9" />
            <Link href="/admin/posts/new" className="btn-primary h-9 px-3 text-[13px]">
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
        <nav className="no-scrollbar mt-2 flex items-center gap-5 overflow-x-auto text-[14px]" aria-label="后台导航">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={t.href}
              className={`inline-flex h-8 shrink-0 items-center border-b-2 ${
                active === t.key
                  ? "border-brand font-semibold text-ink"
                  : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
