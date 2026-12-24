import type { Metadata } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/settings";
import { ToastHost } from "@/components/toast";
import { ConfirmHost } from "@/components/confirm";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "羊毛线报站 · 今日优惠线报",
    template: "%s · 羊毛线报站",
  },
  description:
    "每日人工审核的优惠线报：电商优惠券、话费流量、出行优惠、游戏福利、银行活动，看完就能薅。",
  alternates: {
    types: { "application/rss+xml": "/feed.xml" },
  },
};

const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <ToastHost />
        <ConfirmHost />
      </body>
    </html>
  );
}
