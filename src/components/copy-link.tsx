"use client";

import { useState } from "react";

export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="h-10 w-full border border-ink/30 text-[13px] font-medium text-ink transition-colors hover:border-ink"
    >
      {copied ? "已复制链接" : "复制本页链接"}
    </button>
  );
}
