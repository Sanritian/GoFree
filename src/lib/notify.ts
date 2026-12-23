/**
 * 新提交通知：任选其一，全部通过环境变量配置，未配置则静默跳过。
 * - NOTIFY_WEBHOOK_URL + NOTIFY_WEBHOOK_TYPE（wecom | dingtalk | feishu | json）
 * - TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 */
export async function notifyNewSubmission(text: string): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  const webhook = process.env.NOTIFY_WEBHOOK_URL;
  if (webhook) {
    const type = process.env.NOTIFY_WEBHOOK_TYPE ?? "wecom";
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

  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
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
