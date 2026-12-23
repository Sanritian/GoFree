import { db } from "@/db";
import { settings } from "@/db/schema";

export type SiteSettings = {
  siteName: string;
  tagline: string;
  trustText: string;
  trustRight: string;
  launchDate: string;
  announcement: string;
  notifyWebhookUrl: string;
  notifyWebhookType: string;
  telegramBotToken: string;
  telegramChatId: string;
  rejectReasons: string;
  blockedDomains: string;
  blockedKeywords: string;
  submissionsEnabled: string;
  maintenanceMode: string;
  maintenanceMessage: string;
  aiApiBase: string;
  aiApiKey: string;
  aiModel: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "羊毛线报站",
  tagline: "每日优惠情报 · 人工审核",
  trustText: "全站线报均经人工审核",
  trustRight: "活动链接均指向官方渠道",
  launchDate: process.env.NEXT_PUBLIC_SITE_LAUNCH_DATE ?? "2026-12-23",
  announcement: "",
  notifyWebhookUrl: "",
  notifyWebhookType: "wecom",
  telegramBotToken: "",
  telegramChatId: "",
  rejectReasons: "链接不安全,不是优惠,重复,信息不足",
  blockedDomains: "",
  blockedKeywords: "",
  submissionsEnabled: "1",
  maintenanceMode: "0",
  maintenanceMessage: "本站正在维护，稍后恢复访问。",
  aiApiBase: "https://api.deepseek.com/v1",
  aiApiKey: "",
  aiModel: "deepseek-chat",
};

/** 公开设置（会渲染到前台，不含通知密钥） */
export const PUBLIC_SETTING_KEYS: (keyof SiteSettings)[] = [
  "siteName",
  "tagline",
  "trustText",
  "trustRight",
  "launchDate",
  "announcement",
  "submissionsEnabled",
  "maintenanceMode",
  "maintenanceMessage",
];

/** 解析换行/逗号分隔的列表 */
export function parseList(raw: string): string[] {
  return raw
    .split(/[\n,，]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getRejectReasons(settings: SiteSettings): string[] {
  const list = parseList(settings.rejectReasons);
  return list.length > 0 ? list.slice(0, 12) : ["链接不安全", "不是优惠", "重复", "信息不足"];
}

export const NOTIFY_SETTING_KEYS: (keyof SiteSettings)[] = [
  "notifyWebhookUrl",
  "notifyWebhookType",
  "telegramBotToken",
  "telegramChatId",
];

export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[];

export async function getSettings(): Promise<SiteSettings> {
  const rows = await db.select().from(settings);
  const result = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (row.key in result) {
      result[row.key as keyof SiteSettings] = row.value;
    }
  }
  return result;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
