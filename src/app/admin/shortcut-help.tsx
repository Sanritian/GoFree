"use client";

import { useEffect, useState } from "react";

/** 后台快捷键帮助：按 ? 或点击按钮打开 */
export function ShortcutHelp() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) {
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center border border-ink/30 px-3 text-[13px] text-ink-2 transition-colors hover:border-ink hover:text-ink"
        aria-label="快捷键帮助"
        title="快捷键帮助（?）"
      >
        ?
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="快捷键帮助"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm border border-line-strong bg-surface px-5 py-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[17px] font-bold">快捷键</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[13px] text-ink-3 hover:text-ink"
              >
                关闭
              </button>
            </div>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-2">待审队列上一条 / 下一条</dt>
                <dd className="font-mono text-ink">↑ / ↓</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-2">通过当前选中项</dt>
                <dd className="font-mono text-ink">A</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-2">驳回当前选中项（按所选理由）</dt>
                <dd className="font-mono text-ink">R</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-2">打开 / 关闭本帮助</dt>
                <dd className="font-mono text-ink">?</dd>
              </div>
            </dl>
            <p className="mt-3 text-[12px] text-ink-3">在输入框、下拉框中输入时快捷键不生效。</p>
          </div>
        </div>
      )}
    </>
  );
}
