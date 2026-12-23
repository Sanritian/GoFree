import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCategories } from "@/lib/categories";
import { getPublishedPosts } from "@/lib/posts";
import { getSettings } from "@/lib/settings";
import { CategoryTabs } from "./category-tabs";
import { CheckIcon, PlusIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { dayString, formatDateWithWeekday, issueNumber } from "./format";

/** 信任条 + 吸顶报头 + 分类 Tab */
export async function SiteHeader() {
  await connection(); // 每请求渲染，保证报头统计与分类实时
  const [categories, posts, settings] = await Promise.all([
    getCategories(),
    getPublishedPosts(),
    getSettings(),
  ]);
  const now = new Date();
  const todayCount = posts.filter(
    (p) => dayString(p.publishedAt) === dayString(now),
  ).length;

  return (
    <>
      <div className="bg-[#17181A] text-[12px] text-[#FBFAF7]/90">
        <div className="mx-auto flex h-8 max-w-6xl items-center justify-between gap-4 px-4">
          <p className="flex min-w-0 items-center gap-1.5">
            <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#8ED9AC]" />
            <span className="truncate">{settings.trustText}</span>
          </p>
          <p className="hidden shrink-0 text-[#FBFAF7]/60 sm:block">
            {settings.trustRight}
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-line-strong bg-paper/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-14 items-center justify-between gap-4 sm:h-16">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5"
              aria-label={`${settings.siteName} 首页`}
            >
              <span className="h-6 w-2.5 bg-brand sm:h-7" aria-hidden="true" />
              <span className="flex flex-col leading-none">
                <span className="font-serif text-[22px] font-bold tracking-[0.14em] sm:text-[26px]">
                  {settings.siteName}
                </span>
                <span className="mt-1.5 hidden text-[11px] tracking-[0.08em] text-ink-3 sm:block">
                  {settings.tagline}
                </span>
              </span>
            </Link>
            <p className="hidden text-[13px] tabular-nums text-ink-2 md:block">
              {formatDateWithWeekday(now)} · 第 {issueNumber(now, settings.launchDate)} 期 · 今日已收录{" "}
              <b className="font-semibold text-ink">{todayCount}</b> 条
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <Link
                href="/submit"
                className="btn-primary h-9 shrink-0 px-3 text-[14px] sm:h-10 sm:px-4"
              >
                <PlusIcon className="h-4 w-4" />
                <span>提交线报</span>
              </Link>
            </div>
          </div>

          <Suspense fallback={<div className="h-10" aria-hidden="true" />}>
            <CategoryTabs categories={categories} />
          </Suspense>
        </div>
        {settings.announcement && (
          <div className="border-t border-line bg-brand-soft">
            <p className="mx-auto max-w-6xl px-4 py-1.5 text-[12px] text-brand-dark">
              {settings.announcement}
            </p>
          </div>
        )}
      </header>
    </>
  );
}
