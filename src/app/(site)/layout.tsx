import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingActions } from "@/components/floating-actions";
import { getSettings } from "@/lib/settings";

const DEFAULT_SITE_NAME = "羊毛线报站";
const DEFAULT_TAGLINE = "今日优惠线报";
const DEFAULT_DESCRIPTION =
  "每日人工审核的优惠线报：电商优惠券、话费流量、出行优惠、游戏福利、银行活动，看完就能薅。";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const settings = await getSettings();
  const siteName = settings.siteName.trim() || DEFAULT_SITE_NAME;
  const tagline = settings.tagline.trim() || DEFAULT_TAGLINE;
  return {
    title: {
      default: `${siteName} · ${tagline}`,
      template: `%s · ${siteName}`,
    },
    description: settings.tagline.trim() || DEFAULT_DESCRIPTION,
  };
}

/** 前台（首页 / 详情 / 提交）共用报头与页脚；后台 /admin 不走这个布局 */
export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-[13px] focus:text-paper"
      >
        跳到主要内容
      </a>
      <Suspense fallback={<div className="h-[128px] sm:h-[136px]" aria-hidden="true" />}>
        <SiteHeader />
      </Suspense>
      <div id="main-content" className="flex-1 pb-16 lg:pb-0">
        {children}
      </div>
      <SiteFooter />
      <FloatingActions />
    </>
  );
}
