"use client";

import { useEffect, useState } from "react";

type ToastItem = { id: number; text: string };

/** 全局轻提示：任意客户端组件调用 toast("已保存") 即可 */
export function toast(text: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("gofree-toast", { detail: text }));
}

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    let seq = 0;
    const onToast = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (!text) return;
      const id = ++seq;
      setItems((prev) => [...prev.slice(-2), { id, text }]);
      setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    };
    window.addEventListener("gofree-toast", onToast);
    return () => window.removeEventListener("gofree-toast", onToast);
  }, []);

  if (items.length === 0) return null;
  return (
    <div
      className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 lg:bottom-8"
      aria-live="polite"
      role="status"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className="border border-ink bg-ink px-4 py-2 text-[13px] text-paper shadow-[0_8px_24px_rgba(23,24,26,.15)]"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
