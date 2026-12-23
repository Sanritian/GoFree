"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const HISTORY_KEY = "gofree_search_history";

type Filters = {
  q: string;
  vendor: string;
  type: string;
  tag: string;
};

function readHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveHistory(q: string) {
  const next = [q, ...readHistory().filter((x) => x !== q)].slice(0, 8);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

/** 统一的搜索 + 筛选面板：关键词、厂商/平台、优惠类型、标签可自由组合，条件都写入 URL 参数 */
export function SearchFilter({
  initial,
  categorySlug,
}: {
  initial: Filters;
  categorySlug?: string;
}) {
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>(initial);
  const [history, setHistory] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHref = useRef("");

  const buildHref = (f: Filters) => {
    const params = new URLSearchParams();
    if (categorySlug) params.set("c", categorySlug);
    if (f.q.trim()) params.set("q", f.q.trim());
    if (f.vendor.trim()) params.set("vendor", f.vendor.trim());
    if (f.type.trim()) params.set("type", f.type.trim());
    if (f.tag.trim()) params.set("tag", f.tag.trim());
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  };

  const apply = (f: Filters) => {
    const href = buildHref(f);
    if (href === lastHref.current) return;
    lastHref.current = href;
    if (f.q.trim()) {
      saveHistory(f.q.trim());
      setHistory(readHistory());
    }
    router.push(href);
  };

  const schedule = (next: Filters) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(next), 550);
  };

  const update = (key: keyof Filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    schedule(next);
  };

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const hasFilter = Boolean(
    filters.q.trim() || filters.vendor.trim() || filters.type.trim() || filters.tag.trim(),
  );
  const showHistory = focused && filters.q.trim() === "" && history.length > 0;

  return (
    <div className="mb-4 border border-line bg-surface px-3 py-3">
      <form
        action="/"
        method="get"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (timer.current) clearTimeout(timer.current);
          apply(filters);
        }}
        className="space-y-2"
      >
        {categorySlug && <input type="hidden" name="c" value={categorySlug} />}
        <div className="relative flex flex-wrap gap-2">
          <input
            type="search"
            name="q"
            value={filters.q}
            onChange={(e) => update("q", e.target.value)}
            onFocus={() => {
              setFocused(true);
              setHistory(readHistory());
            }}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder="搜索线报标题、正文、厂商、标签，如：话费、DeepSeek、学生"
            aria-label="搜索线报"
            className="field h-10 min-w-0 flex-1"
          />
          <button type="submit" className="btn-primary h-10 px-5 text-[13px]">
            搜索
          </button>
          {showHistory && (
            <div className="absolute left-0 right-0 top-11 z-20 border border-line-strong bg-surface px-3 py-2 shadow-[0_8px_24px_rgba(23,24,26,.08)]">
              <p className="text-[11px] text-ink-3">最近搜索</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {history.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      const next = { ...filters, q: h };
                      setFilters(next);
                      apply(next);
                    }}
                    className="tag hover:border-ink hover:text-ink"
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <input
            type="text"
            name="vendor"
            value={filters.vendor}
            onChange={(e) => update("vendor", e.target.value)}
            placeholder="厂商 / 平台"
            aria-label="按厂商或平台筛选"
            className="field h-9 w-32"
          />
          <input
            type="text"
            name="type"
            value={filters.type}
            onChange={(e) => update("type", e.target.value)}
            placeholder="优惠类型"
            aria-label="按优惠类型筛选"
            className="field h-9 w-32"
          />
          <input
            type="text"
            name="tag"
            value={filters.tag}
            onChange={(e) => update("tag", e.target.value)}
            placeholder="标签，如：学生"
            aria-label="按标签筛选"
            className="field h-9 w-32"
          />
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                if (timer.current) clearTimeout(timer.current);
                const next = { q: "", vendor: "", type: "", tag: "" };
                setFilters(next);
                const href = categorySlug ? `/?c=${categorySlug}` : "/";
                lastHref.current = href;
                router.push(href);
              }}
              className="text-ink-3 hover:text-ink"
            >
              清除全部
            </button>
          )}
          <span className="ml-auto hidden text-[12px] text-ink-3 sm:inline">
            条件可任意组合，输入后自动生效
          </span>
        </div>
      </form>
    </div>
  );
}
