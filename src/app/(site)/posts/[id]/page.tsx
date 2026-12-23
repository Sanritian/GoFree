import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPostById, getPublishedPosts } from "@/lib/posts";
import { toPostView } from "@/components/post-view";
import { PostStatus, SourceTag, VerifiedMark } from "@/components/post-item";
import { ExternalIcon } from "@/components/icons";
import { formatTime } from "@/components/format";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) return { title: "线报详情" };
  const post = await getPostById(postId);
  if (!post) return { title: "线报不存在" };
  const description =
    post.summary ?? post.content.replace(/\s+/g, " ").slice(0, 120);
  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article" as const,
      publishedTime: post.publishedAt.toISOString(),
    },
  };
}

export default function PostPage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-8">
          <p className="text-[13px] text-ink-3">加载中…</p>
        </main>
      }
    >
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) notFound();

  const post = await getPostById(postId);
  if (!post) notFound();

  const now = new Date();
  const view = toPostView(post, now);
  const expired = post.isExpired;

  let hostname = "";
  try {
    hostname = new URL(post.url).hostname;
  } catch {
    hostname = post.url;
  }

  const related = (
    await getPublishedPosts({ categorySlug: post.categorySlug })
  )
    .filter((p) => p.id !== post.id && !p.isExpired)
    .slice(0, 5)
    .map((p) => toPostView(p, now));

  const paragraphs = post.content
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto max-w-3xl px-4 py-5 sm:py-8">
      {/* 面包屑 */}
      <nav className="text-[13px] text-ink-3" aria-label="面包屑">
        <Link href="/" className="hover:text-ink">
          ← 返回首页
        </Link>
        <span className="mx-1.5">/</span>
        <Link href={`/?c=${post.categorySlug}`} className="hover:text-ink">
          {post.categoryName}
        </Link>
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <span className="tag">{post.categoryName}</span>
        <SourceTag source={post.source} />
        <VerifiedMark />
      </div>

      <h1 className="mt-2 text-[20px] font-bold leading-[1.3] sm:text-[22px]">
        {post.title}
      </h1>
      <p className="mt-2 text-[12px] tabular-nums text-ink-3">
        发布 {formatTime(post.publishedAt)} · 人工审核
        {post.source === "community" ? " · 来自网友提交" : ""}
      </p>

      {/* 倒计时条（吸顶） */}
      <div
        className={`sticky top-[128px] z-20 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border px-4 py-2.5 text-[13px] sm:top-[136px] ${
          expired
            ? "border-line bg-dead-soft text-ink-3"
            : "border-ok/20 bg-ok-soft"
        }`}
      >
        <PostStatus post={view} precision="second" showEndLabel />
        {post.validity === "longterm" && !expired && (
          <span className="text-ink-2">长期活动，结束时会标注失效</span>
        )}
        {post.validity === "oneshot" && !expired && (
          <span className="text-ink-2">名额有限，领完即止</span>
        )}
      </div>

      {/* 一句话结论 */}
      {post.summary && (
        <p className="mt-4 border border-warn/20 bg-warn-soft px-4 py-3 text-[14px] leading-[1.6] text-ink">
          {post.summary}
        </p>
      )}

      {/* 正文：纯文本按换行分段 */}
      <div className="mt-5 space-y-3 text-[14px] leading-[1.8] text-ink-2 sm:text-[15px]">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {/* 外链主按钮 */}
      <div className="mt-6">
        {expired ? (
          <span className="inline-flex h-10 cursor-not-allowed items-center justify-center bg-dead-soft px-6 text-[14px] font-medium text-ink-3">
            活动已结束
          </span>
        ) : (
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="btn-primary h-10 px-6 text-[14px]"
          >
            去活动页
            <ExternalIcon className="h-4 w-4" />
          </a>
        )}
        <p className="mt-1.5 text-[12px] text-ink-3">
          {expired ? "链接已归档：" : "将离开本站，跳转至 "}
          <span className="font-mono">{hostname}</span>
          {post.source === "official" ? "（官方）" : ""}
        </p>
      </div>

      {/* 相关线报 */}
      {related.length > 0 && (
        <section className="mt-10 border-t border-line-strong pt-4" aria-labelledby="related-title">
          <h2 id="related-title" className="font-serif text-[18px] font-bold">
            相关线报 · {related.length} 条
          </h2>
          <ul className="mt-2">
            {related.map((p) => (
              <li key={p.id} className="border-b border-line py-2.5">
                <Link
                  href={`/posts/${p.id}`}
                  className="group flex items-baseline gap-3"
                >
                  <time className="shrink-0 font-mono text-[12px] tabular-nums text-ink-3">
                    {p.timeLabel}
                  </time>
                  <span className="item-title flex-1">{p.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 text-[13px] text-ink-3">
        线报有误？活动提前结束、链接失效、规则变了，欢迎{" "}
        <Link
          href={`/feedback?post=${post.id}`}
          className="font-medium text-brand hover:text-brand-dark"
        >
          提交纠错
        </Link>
        。
      </p>
    </main>
  );
}
