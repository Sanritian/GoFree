import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingActions } from "@/components/floating-actions";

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
