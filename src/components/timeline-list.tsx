"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PostItem } from "./post-item";
import type { PostView } from "./post-view";
import { formatDate } from "./format";

type Group = { key: string; title: string; posts: PostView[] };

/** 时间线：按「今天 / 昨天 / 更早（按日期）」分组，支持「隐藏已失效」开关 */
export function TimelineList({ posts }: { posts: PostView[] }) {
  const [hideExpired, setHideExpired] = useState(false);

  const groups = useMemo<Group[]>(() => {
    const visible = hideExpired ? posts.filter((p) => !p.isExpired) : posts;
    const map = new Map<string, Group>();
    for (const post of visible) {
      const key = post.dayKey === "earlier" ? post.dayDate : post.dayKey;
      let group = map.get(key);
      if (!group) {
        const title =
          post.dayKey === "today"
            ? "今天"
            : post.dayKey === "yesterday"
              ? "昨天"
              : formatDate(post.publishedAt);
        group = { key, title, posts: [] };
        map.set(key, group);
      }
      group.posts.push(post);
    }
    return [...map.values()];
  }, [posts, hideExpired]);

  const expiredCount = posts.filter((p) => p.isExpired).length;

  return (
    <div>
      {expiredCount > 0 && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            aria-pressed={hideExpired}
            onClick={() => setHideExpired((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[12px] text-ink-3 transition-colors hover:text-ink"
          >
            <span
              aria-hidden="true"
              className={`inline-block h-3 w-3 border ${
                hideExpired ? "border-ink bg-ink" : "border-ink-4 bg-transparent"
              }`}
            />
            隐藏已失效（{expiredCount}）
          </button>
        </div>
      )}

      {groups.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-[18px] font-bold text-ink-2">
            这里暂时没有线报
          </p>
          <p className="mt-1.5 text-[13px] text-ink-3">
            可以换个分类看看，或者{" "}
            <Link
              href="/submit"
              className="font-medium text-brand underline-offset-2 hover:underline"
            >
              提交一条
            </Link>
            。
          </p>
        </div>
      ) : (
        groups.map((group, i) => (
          <section
            key={group.key}
            className={i === 0 ? "" : "mt-8"}
            aria-labelledby={`group-${group.key}`}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-4">
              <h2
                id={`group-${group.key}`}
                className={`font-serif text-[20px] font-bold sm:text-[22px] ${
                  group.key === "today" ? "" : "text-ink-2"
                }`}
              >
                {group.title}
              </h2>
              <p className="text-right text-[12px] tabular-nums text-ink-3">
                已收录 {group.posts.length} 条
              </p>
            </div>
            <div
              className={
                group.key === "today"
                  ? "border-t-2 border-ink"
                  : "border-t border-line-strong"
              }
            >
              {group.posts.map((post) => (
                <PostItem key={post.id} post={post} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
