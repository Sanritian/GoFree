"use client";

import { useRef, useState, useTransition } from "react";
import { fetchAiModels } from "@/app/actions/admin";

const LABEL = "block text-[14px] font-medium";

/** 模型名输入框 + 「拉取模型」按钮：从接口 /models 拉列表，下拉选择后一键填入 */
export function AiModelPicker({ defaultModel }: { defaultModel: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [models, setModels] = useState<string[]>([]);
  const [selected, setSelected] = useState(defaultModel);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const setInput = (value: string) => {
    setSelected(value);
    if (!inputRef.current) return;
    inputRef.current.value = value;
    inputRef.current.dispatchEvent(new Event("input", { bubbles: true }));
    inputRef.current.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const pull = () => {
    setError("");
    const form = document.querySelector<HTMLFormElement>("form[data-settings-form]");
    const base = form ? (form.elements.namedItem("aiApiBase") as HTMLInputElement | null)?.value ?? "" : "";
    const key = form ? (form.elements.namedItem("aiApiKey") as HTMLInputElement | null)?.value ?? "" : "";
    startTransition(async () => {
      try {
        const res = await fetchAiModels({ base, key });
        if (res.ok) {
          setModels(res.models);
          const current = inputRef.current?.value ?? "";
          // 当前模型为空或不在列表里时，自动选第一个
          if (!current || !res.models.includes(current)) {
            setInput(res.models[0]);
          } else {
            setSelected(current);
          }
        } else {
          setModels([]);
          setError(res.error);
        }
      } catch {
        setModels([]);
        setError("拉取失败，请稍后重试");
      }
    });
  };

  return (
    <div>
      <label htmlFor="aiModel" className={LABEL}>
        模型名称
      </label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <input
          ref={inputRef}
          id="aiModel"
          name="aiModel"
          defaultValue={defaultModel}
          onChange={(e) => setSelected(e.target.value)}
          placeholder="deepseek-chat"
          className="field h-10 min-w-0 flex-1 font-mono text-[12px]"
        />
        <button
          type="button"
          onClick={pull}
          disabled={pending}
          className="h-10 shrink-0 border border-ink/30 px-3 text-[13px] transition-colors hover:border-ink disabled:opacity-60"
        >
          {pending ? "拉取中…" : "拉取模型"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-brand-dark">
          {error}
        </p>
      )}
      {models.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label htmlFor="aiModelSelect" className="text-[12px] text-ink-3">
            已拉取 {models.length} 个模型：
          </label>
          <select
            id="aiModelSelect"
            value={models.includes(selected) ? selected : models[0]}
            onChange={(e) => setInput(e.target.value)}
            className="field h-9 w-64 font-mono text-[12px]"
          >
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
