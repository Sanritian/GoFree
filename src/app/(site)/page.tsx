import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getPublishedPosts } from "@/lib/posts";
import { getCategories } from "@/lib/categories";
import { toPostView } from "@/components/post-view";
import { FeaturedSection } from "@/components/featured";
import { TimelineList } from "@/components/timeline-list";
import { PlusIcon, ArrowIcon } from "@/components/icons";
import { SearchBox } from "@/components/search-box";
import { HomeSkeleton } from "@/components/skeleton";
import { MaintenanceScreen } from "@/components/maintenance";
import { getSettings } from "@/lib/settings";
import { OFFER_TYPES, REGIONS, VENDORS } from "@/lib/ai";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

const PAGE_SIZE = 20;

function firstParam(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" ? s.trim() : "";
}

async function HomeContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const settings = await getSettings();
  if (settings.maintenanceMode === "1") {
    return <MaintenanceScreen message={settings.maintenanceMessage} />;
  }
  const sp = await searchParams;
  const categorySlug = firstParam(sp.c) || undefined;
  const q = firstParam(sp.q);
  const vendor = firstParam(sp.vendor) || undefined;
  const offerType = firstParam(sp.type) || undefined;
  const region = firstParam(sp.region) || undefined;
  const tag = firstParam(sp.tag) || undefined;
  const suffix = firstParam(sp.suffix) || undefined;
  const pageRaw = Number(firstParam(sp.page));
  const page = Number.isInteger(pageRaw) && pageRaw > 1 ? Math.min(pageRaw, 50) : 1;

  const [categories, posts] = await Promise.all([
    getCategories(),
    getPublishedPosts({
      categorySlug,
      includeExpired: true,
      q: q || undefined,
      vendor,
      offerType,
      region,
      tag,
      suffix,
      limit: page * PAGE_SIZE + 1,
    }),
  ]);
  const validSlug =
    categorySlug && categories.some((c) => c.slug === categorySlug)
      ? categorySlug
      : undefined;
  const hasMore = posts.length > page * PAGE_SIZE;
  const pagePosts = hasMore ? posts.slice(0, page * PAGE_SIZE) : posts;

  const now = new Date();
  const views = pagePosts.map((p) => toPostView(p, now));
  const featured = q
    ? []
    : views.filter((p) => p.isFeatured && !p.isExpired).slice(0, 2);
  const featuredIds = new Set(featured.map((p) => p.id));
  const timeline = views.filter((p) => !featuredIds.has(p.id));
  const activeCategory = categories.find((c) => c.slug === validSlug);

  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (validSlug) params.set("c", validSlug);
    if (q) params.set("q", q);
    if (vendor) params.set("vendor", vendor);
    if (offerType) params.set("type", offerType);
    if (region) params.set("region", region);
    if (tag) params.set("tag", tag);
    if (suffix) params.set("suffix", suffix);
    if (n > 1) params.set("page", String(n));
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  };
  const hasAiFilter = Boolean(vendor || offerType || region || tag || suffix);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8 lg:grid lg:grid-cols-12 lg:gap-10">
      <div className="min-w-0 lg:col-span-8">
        {/* 搜索 */}
        <SearchBox initialQ={q} categorySlug={validSlug} />

        {/* AI 羊毛筛选 */}
        <form action="/" method="get" className="mb-4 flex flex-wrap items-center gap-2 text-[13px]">
          {validSlug && <input type="hidden" name="c" value={validSlug} />}
          {q && <input type="hidden" name="q" value={q} />}
          <select name="vendor" defaultValue={vendor ?? ""} aria-label="按厂商筛选" className="field h-9 w-32">
            <option value="">全部厂商</option>
            {VENDORS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select name="type" defaultValue={offerType ?? ""} aria-label="按优惠类型筛选" className="field h-9 w-36">
            <option value="">全部类型</option>
            {Object.entries(OFFER_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select name="region" defaultValue={region ?? ""} aria-label="按地区筛选" className="field h-9 w-32">
            <option value="">全部地区</option>
            {Object.entries(REGIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="tag"
            defaultValue={tag ?? ""}
            placeholder="标签，如：学生"
            aria-label="按标签筛选"
            className="field h-9 w-32"
          />
          <input
            type="text"
            name="suffix"
            defaultValue={suffix ?? ""}
            placeholder="后缀，如：.me"
            aria-label="按域名后缀筛选"
            className="field h-9 w-28 font-mono"
          />
          <button type="submit" className="h-9 border border-ink/30 px-3 transition-colors hover:border-ink">
            筛选
          </button>
          {hasAiFilter && (
            <Link href={validSlug ? `/?c=${validSlug}` : "/"} className="text-ink-3 hover:text-ink">
              清除筛选
            </Link>
          )}
        </form>

        {(activeCategory || q) && (
          <p className="mb-3 text-[13px] text-ink-2">
            {activeCategory && (
              <>
                当前分类：<b className="font-semibold text-ink">{activeCategory.name}</b>
              </>
            )}
            {activeCategory && q && <span className="mx-2 text-ink-4">·</span>}
            {q && (
              <>
                搜索：<b className="font-semibold text-ink">「{q}」</b>
              </>
            )}
            <Link href="/" className="ml-3 text-brand hover:text-brand-dark">
              清除筛选
            </Link>
          </p>
        )}

        <FeaturedSection posts={featured} />
        <TimelineList posts={timeline} />

        {q && pagePosts.length === 0 && (
          <div className="mt-4 border border-dashed border-ink/25 px-4 py-5 text-center">
            <p className="text-[13px] text-ink-2">没有找到与「{q}」相关的线报，可以试试这些分类：</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/?c=${c.slug}`}
                  className="tag h-7 px-2.5 hover:border-ink hover:text-ink"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {hasMore && (
          <div className="mt-6 text-center">
            <Link href={pageHref(page + 1)} className="btn-secondary h-10 px-6 text-[14px]">
              加载更早的线报
            </Link>
          </div>
        )}

        {/* 列表尾部 CTA */}
        <section className="mt-8 border border-dashed border-ink/25 px-4 py-6 text-center">
          <p className="font-serif text-[18px] font-bold sm:text-[20px]">
            发现了值得薅的优惠？
          </p>
          <p className="mt-1.5 text-[13px] text-ink-2">
            提交后通常 30 分钟内完成人工审核，通过后立即上线
          </p>
          <Link href="/submit" className="btn-primary mt-4 h-10 px-5 text-[14px]">
            <PlusIcon className="h-4 w-4" />
            提交线报
          </Link>
        </section>

        {/* 移动端：本站如何运作（桌面端在侧栏） */}
        <section
          className="mt-8 border-t border-line-strong pt-5 lg:hidden"
          aria-labelledby="how-mobile"
        >
          <h2 id="how-mobile" className="font-serif text-[18px] font-bold">
            本站如何运作
          </h2>
          <ol className="mt-3 grid grid-cols-3 gap-3 text-[12px] leading-[1.6] text-ink-2">
            <li>
              <b className="mb-0.5 block font-mono text-[14px] font-semibold text-brand">01</b>
              提交或发现优惠
            </li>
            <li>
              <b className="mb-0.5 block font-mono text-[14px] font-semibold text-brand">02</b>
              人工核验真实性与链接安全
            </li>
            <li>
              <b className="mb-0.5 block font-mono text-[14px] font-semibold text-brand">03</b>
              通过后发布，到期标注失效
            </li>
          </ol>
          <p className="mt-3 text-[12px] text-ink-3">
            不收录：要先付费或拉人头的「优惠」、来源不明的 App、付费推广位。
          </p>
        </section>
      </div>

      {/* 桌面侧栏 */}
      <aside className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-[150px] space-y-8">
          <section className="border-t-2 border-ink pt-4">
            <h2 className="font-serif text-[20px] font-bold">本站如何运作</h2>
            <ol className="mt-4 space-y-4 text-[13px] leading-[1.6] text-ink-2">
              <li className="flex gap-3">
                <span className="shrink-0 font-mono font-semibold tabular-nums text-brand">01</span>
                <span>编辑与网友发现优惠，提交到本站</span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 font-mono font-semibold tabular-nums text-brand">02</span>
                <span>人工核验：活动是否真实、链接是否指向官方渠道、有没有隐藏门槛</span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 font-mono font-semibold tabular-nums text-brand">03</span>
                <span>通过后发布；到期自动标记「已失效」并保留存档</span>
              </li>
            </ol>
          </section>

          <section className="border-t border-line-strong pt-4">
            <h2 className="text-[14px] font-semibold">我们不收录</h2>
            <ul className="mt-3 space-y-2 text-[13px] leading-[1.6] text-ink-2">
              <li className="flex gap-2">
                <span className="shrink-0 text-brand">—</span>
                <span>需要先付费、拉人头才能享受的「优惠」</span>
              </li>
              <li className="flex gap-2">
                <span className="shrink-0 text-brand">—</span>
                <span>要求下载来源不明 App，或填写过多个人信息</span>
              </li>
              <li className="flex gap-2">
                <span className="shrink-0 text-brand">—</span>
                <span>付费推广位——本站没有这个功能</span>
              </li>
            </ul>
          </section>

          <section className="border-t border-line-strong pt-4">
            <h2 className="text-[14px] font-semibold">发现线报有误？</h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-ink-2">
              活动提前结束、链接失效、规则变了，都欢迎告诉我们。
            </p>
            <Link
              href="/feedback"
              className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:text-brand-dark"
            >
              反馈纠错
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>
      </aside>
    </main>
  );
}
