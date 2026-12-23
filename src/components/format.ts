const TZ = "Asia/Shanghai";

const timeFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TZ,
  month: "numeric",
  day: "numeric",
});

const weekdayFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TZ,
  weekday: "short",
});

const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "10:45" */
export function formatTime(date: Date): string {
  return timeFmt.format(date);
}

/** "12月23日" */
export function formatDate(date: Date): string {
  return dateFmt.format(date);
}

/** "12月23日 周三" */
export function formatDateWithWeekday(date: Date): string {
  return `${dateFmt.format(date)} ${weekdayFmt.format(date)}`;
}

/** 该时区下的 yyyy-mm-dd，用于按天分组 */
export function dayString(date: Date): string {
  return dayFmt.format(date);
}

export type DayBucket = "today" | "yesterday" | "earlier";

export function dayBucket(date: Date, now: Date): DayBucket {
  const d = dayString(date);
  if (d === dayString(now)) return "today";
  const yesterday = new Date(now.getTime() - 24 * 3600 * 1000);
  if (d === dayString(yesterday)) return "yesterday";
  return "earlier";
}

/** 结束时间说明："今日 19:00 结束" / "12月25日 17:00 结束" */
export function formatEndLabel(expiresAt: Date, now: Date): string {
  const bucket = dayBucket(expiresAt, now);
  const time = formatTime(expiresAt);
  if (bucket === "today") return `今日 ${time} 结束`;
  if (bucket === "yesterday") return `昨日 ${time} 结束`;
  return `${formatDate(expiresAt)} ${time} 结束`;
}

/** 报头期号：按开站日期计算，开站当天为第 1 期 */
export function issueNumber(now: Date, launchDate?: string): number {
  const launch =
    launchDate || process.env.NEXT_PUBLIC_SITE_LAUNCH_DATE || "2026-12-23";
  const launchDay = Date.parse(`${launch}T00:00:00+08:00`);
  if (Number.isNaN(launchDay)) return 1;
  const todayStart = Date.parse(`${dayString(now)}T00:00:00+08:00`);
  return Math.max(1, Math.floor((todayStart - launchDay) / 86400000) + 1);
}
