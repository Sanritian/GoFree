import Link from "next/link";
import { PostStatus, SourceTag, VerifiedMark } from "./post-item";
import type { PostView } from "./post-view";

/** 编辑精选：最多 2 条，左红竖线 + 浅红底，右上角「人工核验」印章（全站仅此处） */
export function FeaturedSection({ posts }: { posts: PostView[] }) {
  if (posts.length === 0) return null;
  return (
    <section
      className="relative mb-6 border border-brand/25 border-l-4 border-l-brand bg-brand-soft sm:mb-8"
      aria-labelledby="featured-title"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-3.5 hidden h-[58px] w-[58px] -rotate-6 select-none items-center justify-center rounded-full border-[1.5px] border-brand/50 text-center text-[10px] font-semibold leading-[1.3] tracking-[0.2em] text-brand/60 sm:flex"
      >
        人工
        <br />
        核验
      </span>
      <div className="flex items-center gap-2 px-4 pt-3 sm:px-5">
        <span className="tag tag-top">置顶</span>
        <h2 id="featured-title" className="text-[13px] font-semibold text-brand-dark">
          编辑精选
        </h2>
        <span className="hidden text-[12px] text-ink-3 sm:inline">
          编辑核验过的活动
        </span>
      </div>

      {posts.map((post, i) => (
        <Link
          key={post.id}
          href={`/posts/${post.id}`}
          className={`group block px-4 py-3 transition-colors hover:bg-brand-tint/70 sm:px-5 ${
            i > 0 ? "border-t border-brand/15" : ""
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 sm:pr-16">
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
          </div>
          <h3
            className={`mt-1.5 font-bold leading-[1.4] transition-colors group-hover:text-brand-dark ${
              i === 0 ? "text-[17px] sm:text-[18px]" : "text-[16px] sm:text-[17px]"
            }`}
          >
            {post.title}
          </h3>
          {i === 0 && post.summary && (
            <p className="mt-1 hidden text-[13px] leading-[1.6] text-ink-2 sm:block sm:text-[14px]">
              {post.summary}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
            <PostStatus post={post} precision="minute" />
            {!post.isExpired && post.validity === "timed" && post.endLabel && (
              <span className="text-ink-3">{post.endLabel}</span>
            )}
            <span className="ml-auto font-medium text-brand">查看详情 →</span>
          </div>
        </Link>
      ))}
    </section>
  );
}
