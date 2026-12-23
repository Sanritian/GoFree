"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Category, PostValidity } from "@/lib/types";

export type PostFormDefaults = {
  title: string;
  summary: string;
  content: string;
  url: string;
  categoryId: number | null;
  validity: PostValidity;
  expiresAt: Date | null;
  isFeatured: boolean;
};

function toLocalInput(date: Date | null): string {
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function PostForm({
  categories,
  defaults,
  action,
  submitLabel,
  cancelHref,
  extra,
}: {
  categories: Category[];
  defaults: PostFormDefaults;
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  cancelHref: string;
  extra?: ReactNode;
}) {
  const [dirty, setDirty] = useState(false);
  const submitting = useRef(false);

  // 有未保存修改时，关闭/刷新页面给出浏览器提醒
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submitting.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return (
    <form
      action={action}
      className="space-y-5"
      onInput={() => setDirty(true)}
      onChange={() => setDirty(true)}
      onSubmit={() => {
        submitting.current = true;
      }}
    >
      {extra}
      <div>
        <label htmlFor="title" className="block text-[14px] font-medium">
          标题 <span className="text-brand">*</span>
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={80}
          defaultValue={defaults.title}
          placeholder="在哪、领什么、省多少"
          className="field mt-1.5"
        />
      </div>
      <div>
        <label htmlFor="url" className="block text-[14px] font-medium">
          活动链接 <span className="text-brand">*</span>
        </label>
        <input
          id="url"
          name="url"
          type="url"
          required
          defaultValue={defaults.url}
          placeholder="https://..."
          className="field mt-1.5"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className="block text-[14px] font-medium">
            分类 <span className="text-brand">*</span>
          </label>
          <select
            id="categoryId"
            name="categoryId"
            required
            defaultValue={defaults.categoryId ?? ""}
            className="field mt-1.5"
          >
            <option value="" disabled>
              请选择
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="validity" className="block text-[14px] font-medium">
            有效期类型
          </label>
          <select
            id="validity"
            name="validity"
            defaultValue={defaults.validity}
            className="field mt-1.5"
          >
            <option value="timed">限时（按截止时间自动失效）</option>
            <option value="longterm">长期有效（不显示倒计时）</option>
            <option value="oneshot">一次性（领完即止，手动标失效）</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="expiresAt" className="block text-[14px] font-medium">
          截止时间 <span className="font-normal text-ink-3">（仅「限时」类型需要，北京时间）</span>
        </label>
        <input
          id="expiresAt"
          name="expiresAt"
          type="datetime-local"
          defaultValue={toLocalInput(defaults.expiresAt)}
          className="field mt-1.5 sm:max-w-xs"
        />
        <p className="mt-1 text-[12px] text-ink-3">
          限时类型不填截止时间时，会自动按「长期有效」发布
        </p>
      </div>
      <div>
        <label htmlFor="summary" className="block text-[14px] font-medium">
          一句话结论 <span className="font-normal text-ink-3">（精选区展示，选填）</span>
        </label>
        <input
          id="summary"
          name="summary"
          defaultValue={defaults.summary}
          className="field mt-1.5"
        />
      </div>
      <div>
        <label htmlFor="content" className="block text-[14px] font-medium">
          正文 <span className="font-normal text-ink-3">（按换行分段，建议写清「怎么薅 / 注意事项」）</span>
        </label>
        <textarea
          id="content"
          name="content"
          rows={10}
          defaultValue={defaults.content}
          className="field mt-1.5 resize-y leading-[1.7]"
        />
      </div>
      <label className="flex items-center gap-2 text-[14px]">
        <input type="checkbox" name="isFeatured" defaultChecked={defaults.isFeatured} />
        设为编辑精选（首页精选区最多展示 2 条）
      </label>
      <div className="flex items-center gap-4 border-t border-line pt-5">
        <button type="submit" className="btn-primary h-10 px-6 text-[14px]">
          {submitLabel}
        </button>
        <a
          href={cancelHref}
          onClick={(e) => {
            if (dirty && !window.confirm("有未保存的修改，确定离开？")) e.preventDefault();
          }}
          className="text-[13px] text-ink-3 hover:text-ink"
        >
          取消
        </a>
        {dirty && <span className="text-[12px] text-warn">有未保存的修改</span>}
      </div>
    </form>
  );
}
