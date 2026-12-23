import type { ReactNode } from "react";
import type { Category } from "@/lib/types";

export type PostFormDefaults = {
  title: string;
  summary: string;
  content: string;
  url: string;
  categoryId: number | null;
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
  extra,
}: {
  categories: Category[];
  defaults: PostFormDefaults;
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  extra?: ReactNode;
}) {
  return (
    <form action={action} className="space-y-4">
      {extra}
      <div>
        <label htmlFor="title" className="block text-sm font-medium">
          标题
        </label>
        <input
          id="title"
          name="title"
          required
          defaultValue={defaults.title}
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="url" className="block text-sm font-medium">
          活动链接
        </label>
        <input
          id="url"
          name="url"
          type="url"
          required
          defaultValue={defaults.url}
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className="block text-sm font-medium">
            分类
          </label>
          <select
            id="categoryId"
            name="categoryId"
            required
            defaultValue={defaults.categoryId ?? ""}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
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
          <label htmlFor="expiresAt" className="block text-sm font-medium">
            结束时间（北京时间，可空）
          </label>
          <input
            id="expiresAt"
            name="expiresAt"
            type="datetime-local"
            defaultValue={toLocalInput(defaults.expiresAt)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div>
        <label htmlFor="summary" className="block text-sm font-medium">
          一句话结论（精选区展示，可空）
        </label>
        <input
          id="summary"
          name="summary"
          defaultValue={defaults.summary}
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="content" className="block text-sm font-medium">
          正文（按换行分段）
        </label>
        <textarea
          id="content"
          name="content"
          rows={8}
          defaultValue={defaults.content}
          className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isFeatured" defaultChecked={defaults.isFeatured} />
        设为编辑精选
      </label>
      <button
        type="submit"
        className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
      >
        {submitLabel}
      </button>
    </form>
  );
}
