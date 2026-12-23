import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPostById, getPublishedPosts } from "@/lib/posts";
import { toPostView } from "@/components/post-view";
import { PostStatus, SourceTag, VerifiedMark } from "@/components/post-item";
import { PostContent } from "@/components/post-content";
import { CopyLinkButton } from "@/components/copy-link";
import { ExternalIcon } from "@/components/icons";
import { formatTime } from "@/components/format";
import { DetailSkeleton } from "@/components/skeleton";
import { MaintenanceScreen } from "@/components/maintenance";
import { getSettings } from "@/lib/settings";
import { CopyCodeButton } from "@/components/copy-code";
import {
  labelOf,
  OFFER_TYPES,
  REGIONS,
  REQUIREMENTS,
  STOCK_STATUS,
  TRUST_LEVELS,
} from "@/lib/ai";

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

const VALIDITY_LABEL = {
  timed: "限时活动",
  longterm: "长期有效",
  oneshot: "一次性 · 领完即止",
} as const;

export default function PostPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PostContentWrapper params={params} />
    </Suspense>
  );
}

async function PostContentWrapper({ params }: { params: Params }) {
  await connection();
  const settings = await getSettings();
  if (settings.maintenanceMode === "1") {
    return <MaintenanceScreen message={settings.maintenanceMessage} />;
  }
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

  const [relatedRaw, allRaw] = await Promise.all([
    getPublishedPosts({ categorySlug: post.categorySlug }),
    getPublishedPosts({ includeExpired: true }),
  ]);
  const related = relatedRaw
    .filter((p) => p.id !== post.id && !p.isExpired)
    .slice(0, 5)
    .map((p) => toPostView(p, now));

  const idx = allRaw.findIndex((p) => p.id === post.id);
  const newer = idx > 0 ? allRaw[idx - 1] : null;
  const older = idx >= 0 && idx < allRaw.length - 1 ? allRaw[idx + 1] : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8 lg:grid lg:grid-cols-12 lg:gap-10">
      <article className="min-w-0 lg:col-span-8">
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
          {post.vendor && <span className="tag border-ink/40 text-ink">{post.vendor}</span>}
          {post.suffix && (
            <span className="tag border-ink/40 font-mono text-ink">{post.suffix}</span>
          )}
          {post.value && (
            <span className="tag border-brand/40 bg-brand-soft text-brand-dark">{post.value}</span>
          )}
          <SourceTag source={post.source} />
          <VerifiedMark />
          <span className="tag">{VALIDITY_LABEL[post.validity]}</span>
          {post.hasReferral && <span className="tag border-warn/50 text-warn">含邀请码</span>}
        </div>
        {post.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {post.tags.map((t) => (
              <Link
                key={t}
                href={`/?tag=${encodeURIComponent(t)}`}
                className="text-[12px] text-ink-3 hover:text-brand"
              >
                #{t}
              </Link>
            ))}
          </div>
        )}

        <h1 className="mt-2 text-[22px] font-bold leading-[1.35] sm:text-[26px]">
          {post.title}
        </h1>
        <p className="mt-2 text-[12px] tabular-nums text-ink-3">
          发布 {formatTime(post.publishedAt)} · 人工审核
          {post.source === "community" ? " · 来自网友提交" : ""}
          {post.verifiedAt
            ? ` · 最后核验 ${post.verifiedAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}`
            : ""}
        </p>

        {/* 已失效提示 */}
        {expired && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-line bg-dead-soft px-4 py-2.5 text-[13px] text-ink-2">
            <span>这条线报已结束，以下内容仅作存档，链接可能已失效。</span>
            <Link
              href={`/feedback?post=${post.id}`}
              className="font-medium text-brand hover:text-brand-dark"
            >
              反馈纠错 →
            </Link>
          </div>
        )}
        {!expired && post.stockStatus === "gone" && (
          <div className="mt-4 border border-line bg-dead-soft px-4 py-2.5 text-[13px] text-ink-2">
            这条线报的名额已抢光，以下内容仅作参考，后续可能补货。
          </div>
        )}
        {post.hasReferral && (
          <div className="mt-4 border border-warn/30 bg-warn-soft px-4 py-2.5 text-[13px] text-ink-2">
            注意：本条链接包含邀请码 / 返利参数，通过链接注册可能给分享者带来奖励，不影响你的权益。
          </div>
        )}
        {post.code && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border border-ink/20 bg-surface px-4 py-3">
            <span className="text-[12px] text-ink-3">兑换码 / 优惠码</span>
            <code className="font-mono text-[15px] font-semibold tracking-wide text-ink">
              {post.code}
            </code>
            <CopyCodeButton code={post.code} />
          </div>
        )}
        {post.riskNote && (
          <div className="mt-4 border-l-4 border-brand bg-brand-soft px-4 py-3">
            <p className="text-[11px] font-semibold tracking-[0.15em] text-brand-dark">风险提示</p>
            <p className="mt-1 text-[14px] leading-[1.7] text-ink">{post.riskNote}</p>
          </div>
        )}

        {/* 倒计时条（吸顶） */}
        <div
          className={`sticky top-[128px] z-20 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border px-4 py-2.5 text-[13px] sm:top-[136px] ${
            expired ? "border-line bg-dead-soft text-ink-3" : "border-ok/20 bg-ok-soft"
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
          <div className="mt-5 border-l-4 border-warn bg-warn-soft px-4 py-3">
            <p className="text-[11px] font-semibold tracking-[0.15em] text-warn">
              一句话结论
            </p>
            <p className="mt-1 text-[14px] leading-[1.7] text-ink sm:text-[15px]">
              {post.summary}
            </p>
          </div>
        )}

        {/* 正文 */}
        <div className="mt-6 border-t border-line pt-5">
          <PostContent content={post.content} />
        </div>

        {/* 移动端行动卡（桌面端在右侧栏） */}
        <div className="mt-6 lg:hidden">
          <ActionCard
            post={post}
            hostname={hostname}
            expired={expired}
            endLabel={view.endLabel}
            publishedLabel={formatTime(post.publishedAt)}
          />
        </div>

        {/* 上一篇 / 下一篇 */}
        {(newer || older) && (
          <nav
            className="mt-8 grid gap-3 border-t border-line pt-4 sm:grid-cols-2"
            aria-label="上一篇与下一篇"
          >
            {newer ? (
              <Link
                href={`/posts/${newer.id}`}
                className="group border border-line px-3 py-2.5 transition-colors hover:border-ink/40"
              >
                <span className="text-[11px] text-ink-3">← 上一篇</span>
                <span className="item-title mt-1 line-clamp-2">{newer.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {older && (
              <Link
                href={`/posts/${older.id}`}
                className="group border border-line px-3 py-2.5 text-right transition-colors hover:border-ink/40"
              >
                <span className="text-[11px] text-ink-3">下一篇 →</span>
                <span className="item-title mt-1 line-clamp-2">{older.title}</span>
              </Link>
            )}
          </nav>
        )}

        {/* 相关线报 */}
        {related.length > 0 && (
          <section
            className="mt-10 border-t border-line-strong pt-4"
            aria-labelledby="related-title"
          >
            <h2 id="related-title" className="font-serif text-[18px] font-bold">
              相关线报 · {related.length} 条
            </h2>
            <ul className="mt-2">
              {related.map((p) => (
                <li key={p.id} className="border-b border-line py-3">
                  <Link href={`/posts/${p.id}`} className="group block">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="tag">{p.categoryName}</span>
                      <SourceTag source={p.source} />
                      <time className="ml-auto font-mono text-[12px] tabular-nums text-ink-3">
                        {p.timeLabel}
                      </time>
                    </div>
                    <span className="item-title mt-1">{p.title}</span>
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
      </article>

      {/* 桌面端右侧行动卡 */}
      <aside className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-[150px]">
          <ActionCard
            post={post}
            hostname={hostname}
            expired={expired}
            endLabel={view.endLabel}
            publishedLabel={formatTime(post.publishedAt)}
          />
        </div>
      </aside>
    </main>
  );
}

function ActionCard({
  post,
  hostname,
  expired,
  endLabel,
  publishedLabel,
}: {
  post: {
    id: number;
    source: "official" | "community";
    validity: "timed" | "longterm" | "oneshot";
    categoryName: string;
    url: string;
    expiresAt: Date | null;
    vendor: string | null;
    offerType: string | null;
    region: string | null;
    requirements: string[];
    value: string | null;
    stockStatus: string;
    trustLevel: string | null;
    verifiedAt: Date | null;
    suffix: string | null;
    renewalPrice: string | null;
  };
  hostname: string;
  expired: boolean;
  endLabel: string;
  publishedLabel: string;
}) {
  return (
    <section
      className="border border-line-strong bg-surface px-4 py-4"
      aria-label="活动入口与信息"
    >
      <h2 className="font-serif text-[16px] font-bold">活动入口</h2>
      <div className="mt-3">
        {expired ? (
          <span className="flex h-10 w-full cursor-not-allowed items-center justify-center bg-dead-soft text-[14px] font-medium text-ink-3">
            活动已结束
          </span>
        ) : (
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="btn-primary h-10 w-full text-[14px]"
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

      <dl className="mt-4 space-y-2 border-t border-line pt-3 text-[13px]">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">有效期</dt>
          <dd className="text-right text-ink">
            {VALIDITY_LABEL[post.validity]}
            {post.validity === "timed" && post.expiresAt && !expired && (
              <span className="block text-[12px] text-ink-2">{endLabel}</span>
            )}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">分类</dt>
          <dd className="text-ink">{post.categoryName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">来源</dt>
          <dd className="text-ink">
            {post.source === "official" ? "官方渠道" : "网友提交"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">发布时间</dt>
          <dd className="font-mono tabular-nums text-ink">{publishedLabel}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-3">审核状态</dt>
          <dd className="text-ok">已人工审核</dd>
        </div>
        {post.vendor && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">厂商 / 模型</dt>
            <dd className="text-ink">{post.vendor}</dd>
          </div>
        )}
        {post.offerType && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">优惠类型</dt>
            <dd className="text-ink">{labelOf(OFFER_TYPES, post.offerType)}</dd>
          </div>
        )}
        {post.value && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">额度 / 价值</dt>
            <dd className="text-ink">{post.value}</dd>
          </div>
        )}
        {post.suffix && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">域名后缀</dt>
            <dd className="font-mono text-ink">{post.suffix}</dd>
          </div>
        )}
        {post.renewalPrice && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">续费价格</dt>
            <dd className="text-right text-ink">{post.renewalPrice}</dd>
          </div>
        )}
        {post.region && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">地区</dt>
            <dd className="text-ink">{labelOf(REGIONS, post.region)}</dd>
          </div>
        )}
        {post.requirements.length > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">参与门槛</dt>
            <dd className="text-right text-ink">
              {post.requirements.map((r) => labelOf(REQUIREMENTS, r)).join("、")}
            </dd>
          </div>
        )}
        {post.trustLevel && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">可信度</dt>
            <dd className="text-ink">{labelOf(TRUST_LEVELS, post.trustLevel)}</dd>
          </div>
        )}
        {post.verifiedAt && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">最后核验</dt>
            <dd className="font-mono text-[12px] tabular-nums text-ink">
              {post.verifiedAt.toLocaleString("zh-CN", {
                timeZone: "Asia/Shanghai",
                month: "numeric",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </dd>
          </div>
        )}
        {post.stockStatus !== "available" && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-3">库存状态</dt>
            <dd className={post.stockStatus === "gone" ? "text-dead" : "text-warn"}>
              {labelOf(STOCK_STATUS, post.stockStatus)}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4 space-y-2 border-t border-line pt-3">
        <CopyLinkButton />
        <Link
          href={`/feedback?post=${post.id}`}
          className="flex h-10 w-full items-center justify-center border border-transparent text-[13px] text-ink-3 transition-colors hover:text-brand"
        >
          这条线报有误？反馈纠错
        </Link>
      </div>
    </section>
  );
}
