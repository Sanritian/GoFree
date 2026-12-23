"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** 停留在后台时轮询待审数量，有新提交时提示刷新 */
export function PendingPoller({ initialCount }: { initialCount: number }) {
  const router = useRouter();
  const [serverCount, setServerCount] = useState(initialCount);
  const [refreshing, setRefreshing] = useState(false);

  const check = useCallback(async () => {
    try {
      const res = await fetch("/admin/api/pending-count", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { count?: number };
      if (typeof data.count === "number") setServerCount(data.count);
    } catch {
      // 忽略网络错误
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(check, 30000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [check]);

  const diff = serverCount - initialCount;
  if (diff <= 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark">
      <span>有 {diff} 条新提交，列表可能不是最新的。</span>
      <button
        type="button"
        disabled={refreshing}
        onClick={() => {
          setRefreshing(true);
          router.refresh();
          setTimeout(() => {
            setRefreshing(false);
            setServerCount(initialCount);
          }, 600);
        }}
        className="btn-primary h-8 px-3 text-[12px] disabled:opacity-60"
      >
        {refreshing ? "刷新中…" : "刷新列表"}
      </button>
    </div>
  );
}
