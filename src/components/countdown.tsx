"use client";

import { useEffect, useState } from "react";

type Props = {
  /** 活动结束时间（毫秒时间戳） */
  expiresAtMs: number;
  /** 服务端渲染时计算的剩余毫秒，保证首屏与 hydration 一致 */
  initialRemainingMs: number;
  /** 列表到分钟，详情到秒 */
  precision: "minute" | "second";
  /** 已失效时展示的说明，如「今日 10:00 结束」 */
  expiredLabel?: string;
  className?: string;
};

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function remainingText(ms: number, precision: "minute" | "second"): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  if (days >= 1) {
    const hours = Math.floor((totalSec % 86400) / 3600);
    return `剩 ${days} 天 ${pad(hours)} 小时`;
  }
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (precision === "minute") return `剩 ${pad(h)}:${pad(m)}`;
  const s = totalSec % 60;
  return `剩 ${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * 状态 + 倒计时。剩余 < 1 小时自动切「即将结束」（琥珀），归零切「已失效」（灰）。
 * 首屏使用服务端传入的初始值，挂载后按真实时间每秒刷新。
 */
export function Countdown({
  expiresAtMs,
  initialRemainingMs,
  precision,
  expiredLabel,
  className = "",
}: Props) {
  const [remaining, setRemaining] = useState(initialRemainingMs);

  useEffect(() => {
    const tick = () => setRemaining(expiresAtMs - Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAtMs]);

  if (remaining <= 0) {
    return (
      <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}>
        <span className="status text-dead">已失效</span>
        {expiredLabel ? <span className="text-ink-3">{expiredLabel}</span> : null}
      </span>
    );
  }

  const endingSoon = remaining < 3600 * 1000;
  const color = endingSoon ? "text-warn font-medium" : "text-ok";

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}>
      <span className={`status ${color}`}>{endingSoon ? "即将结束" : "进行中"}</span>
      <span
        className={`font-mono tabular-nums ${endingSoon ? "text-warn font-medium" : "text-ink-2"}`}
      >
        {remainingText(remaining, precision)}
      </span>
    </span>
  );
}
