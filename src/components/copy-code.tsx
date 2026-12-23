"use client";

import { useState } from "react";
import { toast } from "./toast";

/** 复制兑换码 / 优惠码 */
export function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          toast("已复制兑换码");
          setTimeout(() => setCopied(false), 1800);
        } catch {
          toast("复制失败，请手动复制");
        }
      }}
      className="h-8 shrink-0 border border-brand/50 bg-brand px-3 text-[12px] font-medium text-white transition-colors hover:bg-brand-dark"
    >
      {copied ? "已复制" : "复制"}
    </button>
  );
}
