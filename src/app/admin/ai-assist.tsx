"use client";

import { useState, useTransition } from "react";
import { suggestForSubmission } from "@/app/actions/admin";
import type { AssistSuggestion } from "@/lib/ai-assist";
import { toast } from "@/components/toast";

/** 把建议值写回页面上的 PostForm（按 name 找控件并触发 input 事件，让脏标记生效） */
function fillForm(s: AssistSuggestion) {
  const form = document.querySelector<HTMLFormElement>("form[data-post-form]");
  if (!form) return;
  const set = (name: string, value?: string) => {
    if (!value) return;
    const el = form.elements.namedItem(name);
    if (!el) return;
    const field = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    if (field.tagName === "SELECT") {
      const exists = Array.from((field as HTMLSelectElement).options).some(
        (o) => o.value === value,
      );
      if (!exists) return;
    }
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  };
  set("title", s.title);
  set("summary", s.summary);
  set("vendor", s.vendor);
  set("offerType", s.offerType);
  set("value", s.value);
  set("requirements", s.requirements);
  set("tags", s.tags);
}

export function AiAssistPanel({ submissionId }: { submissionId: number }) {
  const [result, setResult] = useState<AssistSuggestion | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const run = () => {
    setError("");
    setResult(null);
    startTransition(async () => {
      try {
        const res = await suggestForSubmission(submissionId);
        if (res.ok) setResult(res.suggestion);
        else setError(res.error);
      } catch {
        setError("AI 请求失败，请稍后重试");
      }
    });
  };

  const rows: { label: string; value?: string }[] = result
    ? [
        { label: "标题", value: result.title },
        { label: "一句话结论", value: result.summary },
        { label: "分类 slug", value: result.categorySlug },
        { label: "厂商 / 平台", value: result.vendor },
        { label: "优惠类型", value: result.offerType },
        { label: "额度 / 价值", value: result.value },
        { label: "参与门槛", value: result.requirements },
        { label: "标签", value: result.tags },
      ].filter((r) => r.value)
    : [];

  return (
    <section className="mb-4 border border-line-strong bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[14px] font-semibold">AI 预审建议</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">
            可选辅助：AI 只给填写建议和风险提示，不会自动通过；请人工确认后再发布。
          </p>
        </div>
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="h-9 border border-ink/30 px-3 text-[13px] transition-colors hover:border-ink disabled:opacity-60"
        >
          {pending ? "分析中…" : result ? "重新生成建议" : "让 AI 给建议"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-3 border-t border-line pt-3">
          {rows.length === 0 && result.riskNotes.length === 0 ? (
            <p className="text-[13px] text-ink-3">AI 没有给出可用建议。</p>
          ) : (
            <>
              {rows.length > 0 && (
                <dl className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
                  {rows.map((r) => (
                    <div key={r.label} className="flex gap-2">
                      <dt className="w-20 shrink-0 text-ink-3">{r.label}</dt>
                      <dd className="min-w-0 flex-1 text-ink">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {result.riskNotes.length > 0 && (
                <div className="mt-3 border-l-4 border-warn bg-warn-soft px-3 py-2 text-[13px]">
                  <p className="font-semibold text-warn">风险提示（建议人工核对）</p>
                  <ul className="mt-1 space-y-1 text-ink-2">
                    {result.riskNotes.map((n) => (
                      <li key={n}>· {n}</li>
                    ))}
                  </ul>
                </div>
              )}
              {rows.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      fillForm(result);
                      toast("已填入建议，请核对后再保存");
                    }}
                    className="btn-primary h-8 px-3 text-[12px]"
                  >
                    把建议填入表单
                  </button>
                  <span className="text-[12px] text-ink-3">
                    不会改动分类；标题/结论/厂商/类型/额度/门槛/标签会覆盖对应输入框
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
