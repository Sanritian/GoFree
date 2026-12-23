import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import { connection } from "next/server";
import { requireSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { updateSettings } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AdminSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminSettingsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminSettingsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireSession();
  const [settings, sp] = await Promise.all([getSettings(), searchParams]);
  const saved = sp.saved === "1";

  return (
    <>
      <AdminNav active="settings" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">站点设置</h1>
        <p className="mt-1 text-[13px] text-ink-3">
          修改后前台报头、信任条、期号和公告会立即更新。
        </p>
        {saved && (
          <p className="mt-3 border border-ok/25 bg-ok-soft px-3 py-2 text-[13px] text-ok">
            已保存。
          </p>
        )}
        <form action={updateSettings} className="mt-5 space-y-5 border border-line-strong bg-surface px-4 py-5 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="siteName" className="block text-[14px] font-medium">
                站名
              </label>
              <input id="siteName" name="siteName" defaultValue={settings.siteName} maxLength={20} className="field mt-1.5" />
            </div>
            <div>
              <label htmlFor="tagline" className="block text-[14px] font-medium">
                副标题
              </label>
              <input id="tagline" name="tagline" defaultValue={settings.tagline} maxLength={40} className="field mt-1.5" />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="trustText" className="block text-[14px] font-medium">
                信任条左侧文案
              </label>
              <input id="trustText" name="trustText" defaultValue={settings.trustText} maxLength={50} className="field mt-1.5" />
            </div>
            <div>
              <label htmlFor="trustRight" className="block text-[14px] font-medium">
                信任条右侧文案
              </label>
              <input id="trustRight" name="trustRight" defaultValue={settings.trustRight} maxLength={50} className="field mt-1.5" />
            </div>
          </div>
          <div>
            <label htmlFor="launchDate" className="block text-[14px] font-medium">
              开站日期（用于计算「第 N 期」，开站当天为第 1 期）
            </label>
            <input
              id="launchDate"
              name="launchDate"
              type="date"
              defaultValue={settings.launchDate}
              className="field mt-1.5 sm:max-w-xs"
            />
          </div>
          <div>
            <label htmlFor="announcement" className="block text-[14px] font-medium">
              顶部公告 <span className="font-normal text-ink-3">（留空则不显示）</span>
            </label>
            <textarea
              id="announcement"
              name="announcement"
              rows={2}
              maxLength={200}
              defaultValue={settings.announcement}
              placeholder="例如：春节期间审核可能延迟，敬请谅解"
              className="field mt-1.5 resize-y"
            />
          </div>
          <div className="border-t border-line pt-5">
            <h2 className="font-serif text-[17px] font-bold">新提交通知</h2>
            <p className="mt-1 text-[12px] text-ink-3">
              有网友提交新线报时推送到群或 Telegram；留空表示不启用。环境变量（NOTIFY_WEBHOOK_URL 等）优先于此处的配置。
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="notifyWebhookUrl" className="block text-[14px] font-medium">
                机器人 Webhook 地址
              </label>
              <input
                id="notifyWebhookUrl"
                name="notifyWebhookUrl"
                type="url"
                defaultValue={settings.notifyWebhookUrl}
                placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..."
                className="field mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="notifyWebhookType" className="block text-[14px] font-medium">
                Webhook 类型
              </label>
              <select
                id="notifyWebhookType"
                name="notifyWebhookType"
                defaultValue={settings.notifyWebhookType || "wecom"}
                className="field mt-1.5"
              >
                <option value="wecom">企业微信</option>
                <option value="dingtalk">钉钉</option>
                <option value="feishu">飞书</option>
                <option value="json">通用 JSON（{"{ text }"}）</option>
              </select>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="telegramBotToken" className="block text-[14px] font-medium">
                Telegram Bot Token
              </label>
              <input
                id="telegramBotToken"
                name="telegramBotToken"
                defaultValue={settings.telegramBotToken}
                placeholder="123456:ABC..."
                autoComplete="off"
                className="field mt-1.5 font-mono text-[12px]"
              />
            </div>
            <div>
              <label htmlFor="telegramChatId" className="block text-[14px] font-medium">
                Telegram Chat ID
              </label>
              <input
                id="telegramChatId"
                name="telegramChatId"
                defaultValue={settings.telegramChatId}
                placeholder="-1001234567890"
                autoComplete="off"
                className="field mt-1.5 font-mono text-[12px]"
              />
            </div>
          </div>
          <div className="border-t border-line pt-5">
            <button type="submit" className="btn-primary h-10 px-6 text-[14px]">
              保存设置
            </button>
          </div>
        </form>

        <section className="mt-6 border border-line-strong bg-surface px-4 py-4 text-[13px] leading-[1.7] text-ink-2 sm:px-6">
          <h2 className="text-[14px] font-semibold text-ink">数据备份</h2>
          <p className="mt-1">
            右上角「导出 CSV / JSON」可随时下载全部线报与提交记录。数据库文件在
            <code className="mx-1 font-mono text-[12px]">data/gofree.db</code>，
            命令行执行 <code className="mx-1 font-mono text-[12px]">npm run db:backup</code>{" "}
            会复制到 <code className="mx-1 font-mono text-[12px]">backups/</code>（保留最近 14 份），可配合 crontab 定时执行。
          </p>
        </section>
      </main>
    </>
  );
}
