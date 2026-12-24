"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  batchDeletePosts,
  batchPublishPosts,
  batchSetPostCategory,
  batchSetPostDisabled,
  batchSetPostEnded,
  confirmPostValid,
  deletePost,
  emptyTrash,
  publishPostNow,
  purgeOldTrash,
  purgePost,
  restorePost,
  setPostDisabled,
  setPostEnded,
} from "@/app/actions/admin";
import { confirmDialog } from "@/components/confirm";
import { toast } from "@/components/toast";

export type PostRowView = {
  id: number;
  title: string;
  source: "official" | "community";
  validity: "timed" | "longterm" | "oneshot";
  isFeatured: boolean;
  isDisabled: boolean;
  isDraft: boolean;
  deleted: boolean;
  scheduled: boolean;
  publishedAtLabel: string;
  isExpired: boolean;
  categoryId: number;
  categoryName: string;
  vendor: string | null;
  value: string | null;
  verifiedAtLabel: string;
};

const VALIDITY_LABEL: Record<string, string> = {
  timed: "限时",
  longterm: "长期",
  oneshot: "一次性",
};

function statusOf(p: PostRowView): { label: string; cls: string } {
  if (p.deleted) return { label: "回收站", cls: "text-dead" };
  if (p.isDraft) return { label: "草稿", cls: "text-ink-3" };
  if (p.scheduled) return { label: "定时上线", cls: "text-warn" };
  if (p.isDisabled) return { label: "已下线", cls: "text-dead" };
  if (p.isExpired) return { label: "已失效", cls: "text-dead" };
  return { label: "展示中", cls: "text-ok" };
}

const BTN = "h-8 border border-ink/30 px-2.5 text-[12px] transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";
const BTN_DANGER = "h-8 border border-brand/40 px-2.5 text-[12px] text-brand-dark transition-colors hover:border-brand disabled:cursor-not-allowed disabled:opacity-50";

export function PostsTable({
  rows,
  categories,
  view,
}: {
  rows: PostRowView[];
  categories: { id: number; name: string }[];
  view: string;
}) {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [batchCat, setBatchCat] = useState<string>("");
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  // 点击页面其它地方 / 按 Esc 关闭行内「更多」菜单
  useEffect(() => {
    if (openMenu === null) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest(`[data-row-menu="${openMenu}"]`)) return;
      setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const ids = rows.map((r) => r.id);
  const checkedIds = [...checked].filter((id) => ids.includes(id));
  const allChecked = rows.length > 0 && checkedIds.length === rows.length;
  const inTrash = view === "trash";

  const toggleAll = () => setChecked(allChecked ? new Set() : new Set(ids));
  const toggleOne = (id: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const run = (fn: () => Promise<void>, message: string, after?: () => void) => {
    startTransition(async () => {
      try {
        await fn();
        toast(message);
        after?.();
      } catch (err) {
        if (err && typeof err === "object" && "digest" in err) throw err;
        toast("操作失败，请重试");
      }
    });
  };

  const batch = (fn: (list: number[]) => Promise<void>, message: string) => {
    if (checkedIds.length === 0) return;
    run(() => fn(checkedIds), message, () => setChecked(new Set()));
  };

  const rowMenuItems = (p: PostRowView) => {
    const items: { label: string; danger?: boolean; onClick: () => void }[] = [];
    if (p.isDraft || p.scheduled) {
      items.push({
        label: "立即上线",
        onClick: () => run(() => publishPostNow(p.id), "已立即上线"),
      });
    }
    items.push({
      label: "确认有效",
      onClick: () => run(() => confirmPostValid(p.id), "已刷新最后核验时间"),
    });
    if (p.validity !== "timed") {
      items.push({
        label: p.isExpired ? "恢复有效" : "标记失效",
        onClick: () =>
          run(
            () => setPostEnded(p.id, !p.isExpired),
            p.isExpired ? "已恢复有效" : "已标记失效",
          ),
      });
    }
    items.push({
      label: p.isDisabled ? "恢复上线" : "下线",
      onClick: () =>
        run(
          () => setPostDisabled(p.id, !p.isDisabled),
          p.isDisabled ? "已恢复上线" : "已下线",
        ),
    });
    items.push({
      label: "删除",
      danger: true,
      onClick: async () => {
        if (
          await confirmDialog({
            message: `确定删除「${p.title}」？将移入回收站，可恢复。`,
            danger: true,
          })
        ) {
          run(() => deletePost(p.id), "已移入回收站");
        }
      },
    });
    return items;
  };

  const rowActions = (p: PostRowView) => (
    <div className="flex flex-wrap items-center gap-2">
      {inTrash ? (
        <>
          <button
            type="button"
            disabled={pending}
            className={BTN}
            onClick={() => run(() => restorePost(p.id), "已恢复")}
          >
            恢复
          </button>
          <button
            type="button"
            disabled={pending}
            className={BTN_DANGER}
            onClick={async () => {
              if (
                await confirmDialog({
                  message: `彻底删除「${p.title}」？此操作不可恢复。`,
                  danger: true,
                })
              ) {
                run(() => purgePost(p.id), "已彻底删除");
              }
            }}
          >
            彻底删除
          </button>
        </>
      ) : (
        <>
          <Link href={`/admin/posts/${p.id}`} className={`${BTN} inline-flex items-center`}>
            编辑
          </Link>
          {(p.isDraft || p.scheduled) && (
            <button
              type="button"
              disabled={pending}
              className={BTN}
              onClick={() => run(() => publishPostNow(p.id), "已立即上线")}
            >
              立即上线
            </button>
          )}
          {p.validity !== "timed" && (
            <button
              type="button"
              disabled={pending}
              className={BTN}
              onClick={() =>
                run(
                  () => setPostEnded(p.id, !p.isExpired),
                  p.isExpired ? "已恢复有效" : "已标记失效",
                )
              }
            >
              {p.isExpired ? "恢复有效" : "标记失效"}
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            className={BTN}
            onClick={() => run(() => confirmPostValid(p.id), "已刷新最后核验时间")}
            title="确认线报仍有效，刷新最后核验时间"
          >
            确认有效
          </button>
          <button
            type="button"
            disabled={pending}
            className={BTN}
            onClick={() =>
              run(
                () => setPostDisabled(p.id, !p.isDisabled),
                p.isDisabled ? "已恢复上线" : "已下线",
              )
            }
          >
            {p.isDisabled ? "恢复上线" : "下线"}
          </button>
          <button
            type="button"
            disabled={pending}
            className={BTN_DANGER}
            onClick={async () => {
              if (
                await confirmDialog({
                  message: `确定删除「${p.title}」？将移入回收站，可恢复。`,
                  danger: true,
                })
              ) {
                run(() => deletePost(p.id), "已移入回收站");
              }
            }}
          >
            删除
          </button>
        </>
      )}
    </div>
  );

  return (
    <div>
      {/* 批量操作栏 */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border border-line bg-surface px-3 py-2 text-[12px]">
        <span className="text-ink-3">已选 {checkedIds.length} 条</span>
        {inTrash ? (
          <>
            <span className="text-ink-3">回收站中的线报可恢复或彻底删除</span>
            <button
              type="button"
              disabled={pending}
              className={BTN}
              onClick={async () => {
                if (
                  await confirmDialog({
                    message: "清理回收站中删除超过 30 天的线报？",
                    danger: true,
                  })
                ) {
                  run(() => purgeOldTrash(), "已清理 30 天前的回收站内容");
                }
              }}
            >
              清理 30 天前
            </button>
            <button
              type="button"
              disabled={pending}
              className={BTN_DANGER}
              onClick={async () => {
                if (
                  await confirmDialog({
                    message: "确定清空回收站？所有已删除线报将被彻底删除，不可恢复。",
                    danger: true,
                  })
                ) {
                  run(() => emptyTrash(), "回收站已清空");
                }
              }}
            >
              清空回收站
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={checkedIds.length === 0 || pending} className="btn-primary h-8 px-3 text-[12px]" onClick={() => batch(batchPublishPosts, "已批量上线")}>
              批量上线
            </button>
            <button type="button" disabled={checkedIds.length === 0 || pending} className={BTN} onClick={() => batch((l) => batchSetPostDisabled(l, true), "已批量下线")}>
              批量下线
            </button>
            <button type="button" disabled={checkedIds.length === 0 || pending} className={BTN} onClick={() => batch((l) => batchSetPostDisabled(l, false), "已批量恢复上线")}>
              批量恢复上线
            </button>
            <button type="button" disabled={checkedIds.length === 0 || pending} className={BTN} onClick={() => batch((l) => batchSetPostEnded(l, true), "已批量标记失效")}>
              批量标记失效
            </button>
            <button type="button" disabled={checkedIds.length === 0 || pending} className={BTN} onClick={() => batch((l) => batchSetPostEnded(l, false), "已批量恢复有效")}>
              批量恢复有效
            </button>
            <span className="mx-1 inline-flex items-center gap-1">
              <select
                value={batchCat}
                onChange={(e) => setBatchCat(e.target.value)}
                aria-label="批量修改分类"
                className="h-8 rounded-[2px] border border-line-strong bg-surface px-1.5 text-[12px]"
              >
                <option value="">改分类…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={checkedIds.length === 0 || !batchCat || pending}
                className={BTN}
                onClick={() => batch((l) => batchSetPostCategory(l, Number(batchCat)), "已批量修改分类")}
              >
                应用
              </button>
            </span>
            <button
              type="button"
              disabled={checkedIds.length === 0 || pending}
              className={BTN_DANGER}
              onClick={async () => {
                if (
                  await confirmDialog({
                    message: `确定把选中的 ${checkedIds.length} 条移入回收站？`,
                    danger: true,
                  })
                ) {
                  batch(batchDeletePosts, "已批量移入回收站");
                }
              }}
            >
              批量删除
            </button>
          </>
        )}
        {pending && <span className="text-brand">处理中…</span>}
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 border border-dashed border-ink/25 px-4 py-10 text-center text-[13px] text-ink-3">
          这个筛选下没有线报。
        </p>
      ) : (
        <>
          {/* 桌面表格 */}
          <div className="mt-3 hidden overflow-x-auto border border-line-strong bg-surface md:block">
            <table className="w-full min-w-[980px] text-left text-[13px]">
              <thead className="border-b border-line bg-paper text-[12px] text-ink-3">
                <tr>
                  <th className="w-8 px-3 py-2.5">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="全选" />
                  </th>
                  <th className="px-3 py-2.5 font-medium">上线时间</th>
                  <th className="px-3 py-2.5 font-medium">标题</th>
                  <th className="px-3 py-2.5 font-medium">分类 / 类型</th>
                  <th className="px-3 py-2.5 font-medium">状态</th>
                  <th className="px-3 py-2.5 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const st = statusOf(p);
                  return (
                    <tr key={p.id} className="border-b border-line align-top last:border-b-0">
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={checked.has(p.id)}
                          onChange={() => toggleOne(p.id)}
                          aria-label={`选择 ${p.title}`}
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-ink-3">
                        {p.publishedAtLabel}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium leading-[1.5]">{p.title}</p>
                        <p className="mt-0.5 text-[12px] text-ink-3">
                          {p.source === "official" ? "官方" : "网友提交"}
                          {p.isFeatured ? " · 精选" : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          <span className="tag">{p.categoryName}</span>
                          <span className="tag">{VALIDITY_LABEL[p.validity] ?? "限时"}</span>
                          {p.vendor && <span className="tag">{p.vendor}</span>}
                          {p.value && <span className="tag">{p.value}</span>}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[12px]">
                        <span className={`status ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="px-3 py-3">
                        {inTrash ? (
                          <div className="flex flex-nowrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={pending}
                              className={BTN}
                              onClick={() => run(() => restorePost(p.id), "已恢复")}
                            >
                              恢复
                            </button>
                            <button
                              type="button"
                              disabled={pending}
                              className={BTN_DANGER}
                              onClick={async () => {
                                if (
                                  await confirmDialog({
                                    message: `彻底删除「${p.title}」？此操作不可恢复。`,
                                    danger: true,
                                  })
                                ) {
                                  run(() => purgePost(p.id), "已彻底删除");
                                }
                              }}
                            >
                              彻底删除
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-nowrap items-center gap-1.5">
                            <Link
                              href={`/admin/posts/${p.id}`}
                              className={`${BTN} inline-flex items-center`}
                            >
                              编辑
                            </Link>
                            <div className="relative" data-row-menu={p.id}>
                              <button
                                type="button"
                                aria-haspopup="menu"
                                aria-expanded={openMenu === p.id}
                                onClick={() =>
                                  setOpenMenu(openMenu === p.id ? null : p.id)
                                }
                                className={BTN}
                              >
                                更多 ▾
                              </button>
                              {openMenu === p.id && (
                                <div
                                  role="menu"
                                  className="absolute right-0 top-full z-30 mt-1 w-36 border border-line-strong bg-surface py-1 shadow-[0_8px_24px_rgba(23,24,26,.12)]"
                                >
                                  {rowMenuItems(p).map((item) => (
                                    <button
                                      key={item.label}
                                      type="button"
                                      role="menuitem"
                                      disabled={pending}
                                      onClick={() => {
                                        setOpenMenu(null);
                                        item.onClick();
                                      }}
                                      className={`block w-full px-3 py-1.5 text-left text-[12px] transition-colors hover:bg-paper disabled:opacity-50 ${
                                        item.danger ? "text-brand-dark" : "text-ink"
                                      }`}
                                    >
                                      {item.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 移动端卡片 */}
          <div className="mt-3 space-y-3 md:hidden">
            {rows.map((p) => {
              const st = statusOf(p);
              return (
                <article key={p.id} className="border border-line-strong bg-surface px-3 py-3">
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={checked.has(p.id)}
                      onChange={() => toggleOne(p.id)}
                      aria-label={`选择 ${p.title}`}
                      className="mt-1"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium leading-[1.5]">{p.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="tag">{p.categoryName}</span>
                        <span className="tag">{VALIDITY_LABEL[p.validity] ?? "限时"}</span>
                        {p.vendor && <span className="tag">{p.vendor}</span>}
                        {p.value && <span className="tag">{p.value}</span>}
                        <span className={`status text-[12px] ${st.cls}`}>{st.label}</span>
                      </div>
                      <p className="mt-1 text-[12px] tabular-nums text-ink-3">
                        {p.publishedAtLabel} · {p.source === "official" ? "官方" : "网友提交"}
                        {p.isFeatured ? " · 精选" : ""}
                        {p.verifiedAtLabel ? ` · 核验 ${p.verifiedAtLabel}` : ""}
                      </p>
                      <div className="mt-2">{rowActions(p)}</div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
