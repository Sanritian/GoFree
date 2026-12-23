import { getSettings } from "./settings";

/**
 * 新提交通知：后台「站点设置」里配置，或通过环境变量配置（环境变量优先）。
 * - webhook：NOTIFY_WEBHOOK_URL + NOTIFY_WEBHOOK_TYPE（wecom | dingtalk | feishu | json）
 * - Telegram：TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 */
export async function notifyNewSubmission(text: string): Promise<void> {
  let settings: Awaited<ReturnType<typeof getSettings>> | null = null;
  try {
    settings = await getSettings();
  } catch {
    settings = null;
  }

  const webhook =
    process.env.NOTIFY_WEBHOOK_URL || settings?.notifyWebhookUrl || "";
  const type =
    process.env.NOTIFY_WEBHOOK_TYPE || settings?.notifyWebhookType || "wecom";
  const tgToken =
    process.env.TELEGRAM_BOT_TOKEN || settings?.telegramBotToken || "";
  const tgChat = process.env.TELEGRAM_CHAT_ID || settings?.telegramChatId || "";

  const tasks: Promise<unknown>[] = [];

  if (webhook) {
    let body: unknown;
    if (type === "feishu") {
      body = { msg_type: "text", content: { text } };
    } else if (type === "json") {
      body = { text };
    } else {
      // 企业微信 / 钉钉 通用 text 格式
      body = { msgtype: "text", text: { content: text } };
    }
    tasks.push(
      fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  }

  if (tgToken && tgChat) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: tgChat, text }),
      }),
    );
  }

  if (tasks.length === 0) return;
  await Promise.allSettled(tasks);
}
