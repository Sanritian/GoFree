import { db } from "@/db";
import { settings } from "@/db/schema";

export type SiteSettings = {
  siteName: string;
  tagline: string;
  trustText: string;
  trustRight: string;
  launchDate: string;
  announcement: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "羊毛线报站",
  tagline: "每日优惠情报 · 人工审核",
  trustText: "全站线报均经人工审核",
  trustRight: "活动链接均指向官方渠道",
  launchDate: process.env.NEXT_PUBLIC_SITE_LAUNCH_DATE ?? "2026-12-23",
  announcement: "",
};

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
