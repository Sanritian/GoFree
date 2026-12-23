import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line-strong">
      <div className="mx-auto max-w-6xl px-4 py-8 text-[12px] leading-[1.7] text-ink-3">
        <p className="font-medium text-ink-2">免责声明</p>
        <p className="mt-1 max-w-3xl">
          本站仅整理公开的优惠信息，活动规则、价格与库存以活动方官方页面为准。参与前请仔细阅读官方规则，不要向任何人提供密码或验证码。
        </p>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
          <span>© 2026 羊毛线报站 · 每条线报均经人工审核</span>
          <Link href="/submit" className="underline-offset-2 hover:text-ink hover:underline">
            提交线报
          </Link>
          <Link href="/feedback" className="underline-offset-2 hover:text-ink hover:underline">
            纠错反馈
          </Link>
          <Link href="/archive" className="underline-offset-2 hover:text-ink hover:underline">
            往期归档
          </Link>
          <a href="/feed.xml" className="underline-offset-2 hover:text-ink hover:underline">
            RSS 订阅
          </a>
        </p>
      </div>
    </footer>
  );
}
