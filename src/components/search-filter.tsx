"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const HISTORY_KEY = "gofree_search_history";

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

/** 首页搜索框：输入防抖自动搜索 + 最近搜索历史，切换分类时保留关键词 */
export function SearchFilter({
  initialQ,
  categorySlug,
}: {
  initialQ: string;
  categorySlug?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQ);
  const [history, setHistory] = useState<string[]>([]);
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHref = useRef("");

  const buildHref = (q: string) => {
    const params = new URLSearchParams();
    if (categorySlug) params.set("c", categorySlug);
    if (q.trim()) params.set("q", q.trim());
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  };

  const apply = (q: string) => {
    const href = buildHref(q);
    if (href === lastHref.current) return;
    lastHref.current = href;
    if (q.trim()) {
      saveHistory(q.trim());
      setHistory(readHistory());
    }
    router.push(href);
  };

  const onChange = (v: string) => {
    setValue(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(v), 550);
  };

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const showHistory = focused && value.trim() === "" && history.length > 0;

  return (
    <div className="relative mb-4">
      <form
        action="/"
        method="get"
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (timer.current) clearTimeout(timer.current);
          apply(value);
        }}
      >
        {categorySlug && <input type="hidden" name="c" value={categorySlug} />}
        <input
          type="search"
          name="q"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            setFocused(true);
            setHistory(readHistory());
          }}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder="搜索线报标题、正文、厂商、标签，如：话费、DeepSeek、学生"
          aria-label="搜索线报"
          className="field h-10 min-w-0 flex-1"
        />
        <button type="submit" className="btn-secondary h-10 px-4 text-[13px]">
          搜索
        </button>
      </form>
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
                  setValue(h);
                  apply(h);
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
  );
}
