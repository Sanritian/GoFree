"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** 危险操作（删除等），默认聚焦取消按钮 */
  danger?: boolean;
};

type ConfirmRequest = ConfirmOptions & { resolve: (ok: boolean) => void };

/**
 * 自定义确认弹窗：替代浏览器原生 confirm()。
 * 用法：if (await confirmDialog("确定删除？")) { ... }
 */
export function confirmDialog(options: string | ConfirmOptions): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const opts: ConfirmOptions = typeof options === "string" ? { message: options } : options;
  return new Promise((resolve) => {
    window.dispatchEvent(
      new CustomEvent<ConfirmRequest>("gofree-confirm", {
        detail: { ...opts, resolve },
      }),
    );
  });
}

export function ConfirmHost() {
  const [queue, setQueue] = useState<ConfirmRequest[]>([]);
  const current = queue[0] ?? null;
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const answeringRef = useRef(false);

  useEffect(() => {
    const onConfirm = (e: Event) => {
      const req = (e as CustomEvent<ConfirmRequest>).detail;
      if (!req) return;
      setQueue((prev) => [...prev, req]);
    };
    window.addEventListener("gofree-confirm", onConfirm);
    return () => window.removeEventListener("gofree-confirm", onConfirm);
  }, []);

  const settle = useCallback(
    (ok: boolean) => {
      if (!current || answeringRef.current) return;
      answeringRef.current = true;
      current.resolve(ok);
      setQueue((prev) => (prev[0] === current ? prev.slice(1) : prev));
    },
    [current],
  );

  useEffect(() => {
    answeringRef.current = false;
    if (!current) return;
    const target = current.danger ? cancelBtnRef.current : confirmBtnRef.current;
    target?.focus();
  }, [current]);

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        settle(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, settle]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-4"
      onClick={() => settle(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={current.title ? "gofree-confirm-title" : undefined}
        aria-describedby="gofree-confirm-message"
        className="w-full max-w-sm border border-line-strong bg-paper p-5 shadow-[0_8px_24px_rgba(23,24,26,.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        {current.title && (
          <h2 id="gofree-confirm-title" className="text-[15px] font-semibold text-ink">
            {current.title}
          </h2>
        )}
        <p
          id="gofree-confirm-message"
          className={`text-[14px] leading-[1.7] text-ink-2 ${current.title ? "mt-2" : ""}`}
        >
          {current.message}
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={() => settle(false)}
            className="h-9 border border-ink/30 px-4 text-[13px] transition-colors hover:border-ink"
          >
            {current.cancelText ?? "取消"}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={() => settle(true)}
            className="btn-primary h-9 px-4 text-[13px]"
          >
            {current.confirmText ?? "确定"}
          </button>
        </div>
      </div>
    </div>
  );
}
