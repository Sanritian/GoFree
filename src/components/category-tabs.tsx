"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Category } from "@/lib/types";

/** 分类 Tab：URL 驱动（/?c=slug），移动端横向滚动，选中项自动滚入视口 */
export function CategoryTabs({ categories }: { categories: Category[] }) {
  const searchParams = useSearchParams();
  const active = searchParams.get("c") ?? "";
  const activeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [active]);

  return (
    <nav className="no-scrollbar -mx-4 overflow-x-auto px-4" aria-label="按分类筛选">
      <ul className="flex gap-6 text-[14px] sm:gap-8">
        <li>
          <Link
            href="/"
            ref={active === "" ? activeRef : undefined}
            className={`tab inline-flex items-center ${active === "" ? "tab-active" : ""}`}
            aria-current={active === "" ? "page" : undefined}
          >
            全部
          </Link>
        </li>
        {categories.map((cat) => (
          <li key={cat.id}>
            <Link
              href={`/?c=${cat.slug}`}
              ref={active === cat.slug ? activeRef : undefined}
              className={`tab inline-flex items-center ${active === cat.slug ? "tab-active" : ""}`}
              aria-current={active === cat.slug ? "page" : undefined}
            >
              {cat.name}
            </Link>
          </li>
        ))}
        <li className="w-4" aria-hidden="true" />
      </ul>
    </nav>
  );
}
