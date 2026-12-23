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

/** 时间线列表项：左时间列 + 标签行 + 标题 + 状态行 + 右箭头（移动端隐藏） */
export function PostItem({ post }: { post: PostView }) {
  const expired = post.isExpired;
  return (
    <article
      className={`group flex gap-3 border-b border-line py-3 ${expired ? "opacity-60" : ""}`}
    >
      <time className="item-time" dateTime={post.publishedAt.toISOString()}>
        {post.timeLabel}
      </time>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span className="tag">{post.categoryName}</span>
          <SourceTag source={post.source} />
          <VerifiedMark />
        </div>
        <h3 className="mt-1">
          <Link
            href={`/posts/${post.id}`}
            className={
              expired
                ? "block text-[15px] font-medium leading-[1.4] text-ink-3 sm:text-[16px]"
                : "item-title"
            }
          >
            {post.title}
          </Link>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
          {post.expiresAt ? (
            <Countdown
              expiresAtMs={post.expiresAt.getTime()}
              initialRemainingMs={post.remainingMs}
              precision="minute"
              expiredLabel={post.endLabel}
            />
          ) : (
            <span className="status text-ok">进行中</span>
          )}
        </div>
      </div>
      <ChevronIcon
        className={`hidden h-4 w-4 shrink-0 self-center text-ink-4 sm:block ${
          expired ? "" : "transition-all group-hover:translate-x-0.5 group-hover:text-brand"
        }`}
      />
    </article>
  );
}
