import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeleton";
import { connection } from "next/server";
import { requireSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { sendTestNotification, updateSettings } from "@/app/actions/admin";
import { AdminNav } from "../admin-nav";
import { ActionForm } from "@/components/action-form";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const LABEL = "block text-[14px] font-medium";
const GROUP = "border border-line-strong bg-surface px-4 py-3 sm:px-5";
const SUMMARY = "cursor-pointer font-serif text-[17px] font-bold";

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
  const open = sp.open === "1";

  return (
    <>
      <AdminNav active="settings" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">站点设置</h1>
        <p className="mt-1 text-[13px] text-ink-3">
          修改后前台报头、信任条、期号和公告会立即更新。各分组可展开/收起。
        </p>
        {saved && (
          <p className="mt-3 border border-ok/25 bg-ok-soft px-3 py-2 text-[13px] text-ok">
            已保存。
          </p>
        )}

        <form action={updateSettings} className="mt-5 space-y-3">
          <details open={open} className={GROUP}>
            <summary className={SUMMARY}>基本</summary>
            <div className="mt-4 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="siteName" className={LABEL}>站名</label>
                  <input id="siteName" name="siteName" defaultValue={settings.siteName} maxLength={20} className="field mt-1.5" />
                </div>
                <div>
                  <label htmlFor="tagline" className={LABEL}>副标题</label>
                  <input id="tagline" name="tagline" defaultValue={settings.tagline} maxLength={40} className="field mt-1.5" />
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="trustText" className={LABEL}>信任条左侧文案</label>
                  <input id="trustText" name="trustText" defaultValue={settings.trustText} maxLength={50} className="field mt-1.5" />
                </div>
                <div>
                  <label htmlFor="trustRight" className={LABEL}>信任条右侧文案</label>
                  <input id="trustRight" name="trustRight" defaultValue={settings.trustRight} maxLength={50} className="field mt-1.5" />
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="launchDate" className={LABEL}>
                    开站日期 <span className="font-normal text-ink-3">（计算「第 N 期」）</span>
                  </label>
                  <input id="launchDate" name="launchDate" type="date" defaultValue={settings.launchDate} className="field mt-1.5" />
                </div>
                <div>
                  <label htmlFor="announcement" className={LABEL}>
                    顶部公告 <span className="font-normal text-ink-3">（留空不显示）</span>
                  </label>
                  <input
                    id="announcement"
                    name="announcement"
                    maxLength={200}
                    defaultValue={settings.announcement}
                    placeholder="例如：春节期间审核可能延迟"
                    className="field mt-1.5"
                  />
                </div>
              </div>
            </div>
          </details>

          <details className={GROUP}>
            <summary className={SUMMARY}>审核与提交</summary>
            <div className="mt-4 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="submissionsEnabled" className={LABEL}>网友提交</label>
                  <select
                    id="submissionsEnabled"
                    name="submissionsEnabled"
                    defaultValue={settings.submissionsEnabled === "0" ? "0" : "1"}
                    className="field mt-1.5"
                  >
                    <option value="1">允许提交</option>
                    <option value="0">暂停提交（提交页显示暂停提示）</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="maintenanceMode" className={LABEL}>维护模式</label>
                  <select
                    id="maintenanceMode"
                    name="maintenanceMode"
                    defaultValue={settings.maintenanceMode === "1" ? "1" : "0"}
                    className="field mt-1.5"
                  >
                    <option value="0">正常访问</option>
                    <option value="1">开启维护（前台显示维护页，后台不受影响）</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="maintenanceMessage" className={LABEL}>维护页文案</label>
                <input
                  id="maintenanceMessage"
                  name="maintenanceMessage"
                  defaultValue={settings.maintenanceMessage}
                  maxLength={120}
                  className="field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="rejectReasons" className={LABEL}>
                  驳回理由 <span className="font-normal text-ink-3">（逗号或换行分隔，最多 12 个）</span>
                </label>
                <textarea
                  id="rejectReasons"
                  name="rejectReasons"
                  rows={2}
                  defaultValue={settings.rejectReasons}
                  className="field mt-1.5 resize-y"
                />
              </div>
            </div>
          </details>

          <details className={GROUP}>
            <summary className={SUMMARY}>新提交通知</summary>
            <div className="mt-4 space-y-5">
              <p className="text-[12px] text-ink-3">
                有网友提交新线报时推送到群或 Telegram；留空表示不启用。环境变量优先于此处的配置。
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="notifyWebhookUrl" className={LABEL}>机器人 Webhook 地址</label>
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
                  <label htmlFor="notifyWebhookType" className={LABEL}>Webhook 类型</label>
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
                  <label htmlFor="telegramBotToken" className={LABEL}>Telegram Bot Token</label>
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
                  <label htmlFor="telegramChatId" className={LABEL}>Telegram Chat ID</label>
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
            </div>
          </details>

          <details className={GROUP}>
            <summary className={SUMMARY}>AI 辅助</summary>
            <div className="mt-4 space-y-5">
              <p className="text-[12px] text-ink-3">
                可选：配置兼容 OpenAI Chat Completions 接口的模型，后台待审编辑页会出现「AI 预审建议」按钮（只给建议，不会自动通过）。环境变量 AI_API_BASE / AI_API_KEY / AI_MODEL 优先于此处的配置。
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="aiApiBase" className={LABEL}>接口地址（Base URL）</label>
                  <input
                    id="aiApiBase"
                    name="aiApiBase"
                    defaultValue={settings.aiApiBase}
                    placeholder="https://api.deepseek.com/v1"
                    className="field mt-1.5 font-mono text-[12px]"
                  />
                </div>
                <div>
                  <label htmlFor="aiModel" className={LABEL}>模型名称</label>
                  <input
                    id="aiModel"
                    name="aiModel"
                    defaultValue={settings.aiModel}
                    placeholder="deepseek-chat"
                    className="field mt-1.5 font-mono text-[12px]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="aiApiKey" className={LABEL}>API Key</label>
                <input
                  id="aiApiKey"
                  name="aiApiKey"
                  type="password"
                  defaultValue={settings.aiApiKey}
                  placeholder="sk-..."
                  autoComplete="off"
                  className="field mt-1.5 font-mono text-[12px]"
                />
                <p className="mt-1 text-[12px] text-ink-3">
                  支持 DeepSeek（https://api.deepseek.com/v1）、通义 DashScope 兼容模式、Gemini OpenAI 兼容接口等任意 OpenAI 兼容服务。
                </p>
              </div>
            </div>
          </details>

          <details className={GROUP}>
            <summary className={SUMMARY}>黑名单</summary>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="blockedDomains" className={LABEL}>
                  域名黑名单 <span className="font-normal text-ink-3">（每行一个，含子域名）</span>
                </label>
                <textarea
                  id="blockedDomains"
                  name="blockedDomains"
                  rows={4}
                  defaultValue={settings.blockedDomains}
                  placeholder={"bit.ly\nt.cn"}
                  className="field mt-1.5 resize-y font-mono text-[12px]"
                />
              </div>
              <div>
                <label htmlFor="blockedKeywords" className={LABEL}>
                  关键词屏蔽 <span className="font-normal text-ink-3">（每行一个，命中标题/说明直接拒收）</span>
                </label>
                <textarea
                  id="blockedKeywords"
                  name="blockedKeywords"
                  rows={4}
                  defaultValue={settings.blockedKeywords}
                  placeholder={"加微信\n刷单"}
                  className="field mt-1.5 resize-y"
                />
              </div>
            </div>
          </details>

          <div className="border-t border-line pt-2">
            <button type="submit" className="btn-primary h-10 px-6 text-[14px]">
              保存设置
            </button>
          </div>
        </form>

        <section className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-line-strong bg-surface px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-[14px] font-semibold">测试通知</h2>
            <p className="mt-0.5 text-[12px] text-ink-3">
              保存通知配置后，点这里发一条测试消息，确认 webhook / Telegram 是否可用。
            </p>
          </div>
          <ActionForm action={sendTestNotification} message="已发送测试通知（如配置正确会收到消息）">
            <button
              type="submit"
              className="h-10 border border-ink/30 px-4 text-[13px] transition-colors hover:border-ink"
            >
              发送测试通知
            </button>
          </ActionForm>
        </section>

        <section className="mt-4 border border-line-strong bg-surface px-4 py-4 text-[13px] leading-[1.7] text-ink-2 sm:px-5">
          <h2 className="text-[14px] font-semibold text-ink">数据备份</h2>
          <p className="mt-1">
            顶部「导出 CSV / JSON」可随时下载全部线报、提交与反馈记录。数据库文件在
            <code className="mx-1 font-mono text-[12px]">data/gofree.db</code>，
            命令行执行 <code className="mx-1 font-mono text-[12px]">npm run db:backup</code>{" "}
            会复制到 <code className="mx-1 font-mono text-[12px]">backups/</code>（保留最近 14 份），可配合 crontab 定时执行。
          </p>
        </section>
      </main>
    </>
  );
}
