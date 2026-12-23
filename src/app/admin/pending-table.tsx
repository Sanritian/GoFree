"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  approveSubmission,
  approveSubmissions,
  rejectSubmission,
  rejectSubmissions,
} from "@/app/actions/admin";
import { toast } from "@/components/toast";

export type PendingItem = {
  id: number;
  title: string;
  content: string;
  url: string;
  host: string;
  nickname: string | null;
  contact: string | null;
  createdAtLabel: string;
  ip: string;
  categoryName: string;
  validityLabel: string;
  vendor: string | null;
  offerTypeLabel: string;
  value: string | null;
  dupReason?: string;
};

export function PendingTable({
  items,
  reasons,
}: {
  items: PendingItem[];
  reasons: string[];
}) {
  const REJECT_REASONS = reasons.length > 0 ? reasons : ["信息不足"];
  const [selectedRaw, setSelected] = useState(0);
  const [checkedRaw, setChecked] = useState<Set<number>>(new Set());
  const [reason, setReason] = useState(REJECT_REASONS[0]);
  const [pending, startTransition] = useTransition();

  // 列表变化后自动收回到有效范围（派生值，不用 effect 同步）
  const selected = Math.min(selectedRaw, Math.max(0, items.length - 1));
  const itemIds = new Set(items.map((i) => i.id));
  const checked = new Set([...checkedRaw].filter((id) => itemIds.has(id)));
  const selectedId = items[selected]?.id;

  useEffect(() => {
    if (items.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "SELECT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((i) => Math.max(0, i - 1));
      } else if ((e.key === "a" || e.key === "A") && selectedId) {
        e.preventDefault();
        startTransition(async () => {
          await approveSubmission(selectedId);
          toast("已通过");
        });
      } else if ((e.key === "r" || e.key === "R") && selectedId) {
        e.preventDefault();
        startTransition(async () => {
          await rejectSubmission(selectedId, reason);
          toast(`已驳回（${reason}）`);
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, selectedId, selected, reason]);

  const allChecked = items.length > 0 && checked.size === items.length;
  const toggleAll = () => {
    setChecked(allChecked ? new Set() : new Set(items.map((i) => i.id)));
  };
  const toggleOne = (id: number) => {
    setChecked(() => {
      const next = new Set(checked);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
          <span className="border border-line px-2 py-1">快捷键：↑↓ 切换 · A 通过 · R 驳回</span>
          {pending && <span className="text-brand">处理中…</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-ink-3">已选 {checked.size} 条</span>
          <button
            type="button"
            disabled={checked.size === 0 || pending}
            onClick={() =>
              startTransition(async () => {
                const n = checked.size;
                await approveSubmissions([...checked]);
                setChecked(new Set());
                toast(`已通过 ${n} 条`);
              })
            }
            className="btn-primary h-8 px-3 text-[12px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            批量通过
          </button>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-label="批量驳回理由"
            className="h-8 rounded-[2px] border border-line-strong bg-surface px-1.5 text-[12px]"
          >
            {REJECT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={checked.size === 0 || pending}
            onClick={() =>
              startTransition(async () => {
                const n = checked.size;
                await rejectSubmissions([...checked], reason);
                setChecked(new Set());
                toast(`已驳回 ${n} 条（${reason}）`);
              })
            }
            className="h-8 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            批量驳回
          </button>
        </div>
      </div>

      <div className="mt-3 hidden overflow-x-auto border border-line-strong bg-surface md:block">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
            <tr>
              <th className="w-8 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  aria-label="全选"
                />
              </th>
              <th className="px-3 py-2.5 font-medium">提交时间</th>
              <th className="px-3 py-2.5 font-medium">标题 / 链接</th>
              <th className="px-3 py-2.5 font-medium">分类</th>
              <th className="px-3 py-2.5 font-medium">提交人</th>
              <th className="px-3 py-2.5 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s, idx) => {
              const isSelected = idx === selected;
              return (
                <tr
                  key={s.id}
                  onClick={() => setSelected(idx)}
                  className={`cursor-pointer border-b border-line align-top last:border-b-0 ${
                    isSelected ? "bg-brand-soft/70" : ""
                  }`}
                >
                  <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={checked.has(s.id)}
                      onChange={() => toggleOne(s.id)}
                      aria-label={`选择 ${s.title}`}
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-ink-3">
                    {s.createdAtLabel}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium leading-[1.5]">
                      {s.title}
                      {s.dupReason && (
                        <span className="tag ml-1.5 border-warn/50 bg-warn-soft text-warn" title={s.dupReason}>
                          疑似重复
                        </span>
                      )}
                    </p>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-0.5 inline-block font-mono text-[12px] text-brand hover:text-brand-dark"
                    >
                      https://{s.host} ↗
                    </a>
                    {s.dupReason && (
                      <p className="mt-1 text-[12px] text-warn">{s.dupReason}</p>
                    )}
                    {s.content && (
                      <details className="mt-1.5 text-[12px] text-ink-2">
                        <summary className="cursor-pointer text-ink-3 hover:text-ink">
                          查看补充说明
                        </summary>
                        <p className="mt-1 whitespace-pre-wrap leading-[1.6]">{s.content}</p>
                      </details>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <span className="tag">{s.categoryName}</span>{" "}
                    <span className="tag">{s.validityLabel}</span>
                    {s.vendor && <span className="tag ml-1">{s.vendor}</span>}
                    {s.offerTypeLabel && <span className="tag ml-1">{s.offerTypeLabel}</span>}
                    {s.value && <span className="tag ml-1">{s.value}</span>}
                  </td>
                  <td className="px-3 py-3 text-[12px] text-ink-2">
                    <div>{s.nickname ?? "匿名网友"}</div>
                    {s.contact && <div>{s.contact}</div>}
                    <div className="font-mono text-ink-3">{s.ip}</div>
                  </td>
                  <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await approveSubmission(s.id);
                            toast("已通过");
                          })
                        }
                        className="btn-primary h-8 px-3 text-[12px] disabled:opacity-50"
                      >
                        通过
                      </button>
                      <Link
                        href={`/admin/submissions/${s.id}`}
                        className="inline-flex h-8 items-center border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink"
                      >
                        编辑后通过
                      </Link>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await rejectSubmission(s.id, reason);
                            toast(`已驳回（${reason}）`);
                          })
                        }
                        className="h-8 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink disabled:opacity-50"
                      >
                        驳回
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 移动端卡片 */}
      <div className="mt-3 space-y-3 md:hidden">
        {items.map((s, idx) => (
          <article
            key={s.id}
            onClick={() => setSelected(idx)}
            className={`border px-3 py-3 ${
              idx === selected ? "border-brand/50 bg-brand-soft/70" : "border-line-strong bg-surface"
            }`}
          >
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={checked.has(s.id)}
                onChange={() => toggleOne(s.id)}
                aria-label={`选择 ${s.title}`}
                className="mt-1"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium leading-[1.5]">
                  {s.title}
                  {s.dupReason && (
                    <span className="tag ml-1.5 border-warn/50 bg-warn-soft text-warn">疑似重复</span>
                  )}
                </p>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="mt-0.5 inline-block font-mono text-[12px] text-brand"
                >
                  https://{s.host} ↗
                </a>
                {s.dupReason && <p className="mt-1 text-[12px] text-warn">{s.dupReason}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="tag">{s.categoryName}</span>
                  <span className="tag">{s.validityLabel}</span>
                  {s.vendor && <span className="tag">{s.vendor}</span>}
                  {s.offerTypeLabel && <span className="tag">{s.offerTypeLabel}</span>}
                  {s.value && <span className="tag">{s.value}</span>}
                  <span className="text-[12px] tabular-nums text-ink-3">{s.createdAtLabel}</span>
                </div>
                {s.content && (
                  <details className="mt-1.5 text-[12px] text-ink-2">
                    <summary className="cursor-pointer text-ink-3">查看补充说明</summary>
                    <p className="mt-1 whitespace-pre-wrap leading-[1.6]">{s.content}</p>
                  </details>
                )}
                <p className="mt-1 text-[12px] text-ink-3">
                  {s.nickname ?? "匿名网友"}
                  {s.contact ? ` · ${s.contact}` : ""} · {s.ip}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await approveSubmission(s.id);
                        toast("已通过");
                      })
                    }
                    className="btn-primary h-8 px-3 text-[12px] disabled:opacity-50"
                  >
                    通过
                  </button>
                  <Link
                    href={`/admin/submissions/${s.id}`}
                    className="inline-flex h-8 items-center border border-ink/30 px-3 text-[12px]"
                  >
                    编辑后通过
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await rejectSubmission(s.id, reason);
                        toast(`已驳回（${reason}）`);
                      })
                    }
                    className="h-8 border border-ink/30 px-3 text-[12px] disabled:opacity-50"
                  >
                    驳回
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
