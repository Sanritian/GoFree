"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckIcon, ChevronIcon } from "./icons";
import { Countdown } from "./countdown";
import type { PostView } from "./post-view";

export function SourceTag({ source }: { source: PostView["source"] }) {
  return source === "official" ? (
    <span className="tag tag-official">官方</span>
  ) : (
    <span className="tag">网友提交</span>
  );
}

export function VerifiedMark() {
  return (
    <span className="verified">
      <CheckIcon className="h-3.5 w-3.5" />
      已审
    </span>
  );
}

/** 状态行：限时→倒计时；长期→长期有效；一次性→领完即止；失效→已失效 */
export function PostStatus({
  post,
  precision,
  showEndLabel = false,
}: {
  post: PostView;
  precision: "minute" | "second";
  showEndLabel?: boolean;
}) {
  if (post.isExpired) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="status text-dead">已失效</span>
        {post.validity === "timed" && post.endLabel ? (
          <span className="text-ink-3">{post.endLabel}</span>
        ) : null}
      </span>
    );
  }
  if (post.validity === "longterm") {
    return <span className="status text-ok">长期有效</span>;
  }
  if (post.validity === "oneshot") {
    return <span className="status text-ok">一次性 · 领完即止</span>;
  }
  if (post.expiresAt) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
        <Countdown
          expiresAtMs={post.expiresAt.getTime()}
          initialRemainingMs={post.remainingMs}
          precision={precision}
          expiredLabel={post.endLabel}
        />
        {showEndLabel && <span className="text-ink-2">{post.endLabel}</span>}
      </span>
    );
  }
  return <span className="status text-ok">进行中</span>;
}

/** 时间线列表项：左时间列 + 标签行 + 标题 + 状态行 + 右箭头（移动端隐藏） */
export function PostItem({ post }: { post: PostView }) {
  const [expired, setExpired] = useState(post.isExpired);

  // 限时线报倒计时归零时，整条自动弱化
  useEffect(() => {
    if (post.isExpired || post.validity !== "timed" || !post.expiresAt) return;
    const ms = post.expiresAt.getTime() - Date.now();
    const timer = setTimeout(() => setExpired(true), Math.max(0, ms) + 50);
    return () => clearTimeout(timer);
  }, [post.isExpired, post.validity, post.expiresAt]);

  const gone = post.stockStatus === "gone";
  const dead = expired || gone;

  return (
    <article
      className={`group flex gap-3 border-b border-line py-3 ${dead ? "opacity-60" : ""}`}
    >
      <time className="item-time" dateTime={post.publishedAt.toISOString()}>
        {post.timeLabel}
      </time>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span className="tag">{post.categoryName}</span>
          {post.vendor && <span className="tag border-ink/40 text-ink">{post.vendor}</span>}
          {post.suffix && (
            <span className="tag border-ink/40 font-mono text-ink">{post.suffix}</span>
          )}
          {post.value && (
            <span className="tag border-brand/40 bg-brand-soft text-brand-dark">
              {post.value}
            </span>
          )}
          <SourceTag source={post.source} />
          <VerifiedMark />
          {post.hasReferral && <span className="tag border-warn/50 text-warn">含邀请码</span>}
          {post.stockStatus === "low" && !dead && (
            <span className="tag border-warn/50 text-warn">库存紧张</span>
          )}
        </div>
        <h3 className="mt-1">
          <Link
            href={`/posts/${post.id}`}
            className={
              dead
                ? "block text-[15px] font-medium leading-[1.4] text-ink-3 sm:text-[16px]"
                : "item-title"
            }
          >
            {post.title}
          </Link>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
          {gone && !expired ? (
            <span className="status text-dead">已抢光</span>
          ) : (
            <PostStatus post={post} precision="minute" />
          )}
          {post.tags.length > 0 && (
            <span className="flex flex-wrap gap-1.5">
              {post.tags.slice(0, 4).map((t) => (
                <span key={t} className="text-[11px] text-ink-3">
                  #{t}
                </span>
              ))}
            </span>
          )}
        </div>
      </div>
      <ChevronIcon
        className={`hidden h-4 w-4 shrink-0 self-center text-ink-4 sm:block ${
          dead ? "" : "transition-all group-hover:translate-x-0.5 group-hover:text-brand"
        }`}
      />
    </article>
  );
}
