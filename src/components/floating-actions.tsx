"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PlusIcon } from "./icons";

/** 移动端底部固定「提交线报」条 + 桌面/移动通用的回到顶部按钮 */
export function FloatingActions() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* 移动端底部固定提交入口 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-paper/95 px-4 py-2 backdrop-blur lg:hidden">
        <Link href="/submit" className="btn-primary h-10 w-full text-[14px]">
          <PlusIcon className="h-4 w-4" />
          提交线报
        </Link>
      </div>

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="回到顶部"
          className="fixed bottom-[72px] right-4 z-30 inline-flex h-10 w-10 items-center justify-center border border-ink/30 bg-paper text-ink-2 transition-colors hover:border-ink hover:text-ink lg:bottom-8 lg:right-8"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path
              d="M8 13V3M4 7l4-4 4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </>
  );
}
