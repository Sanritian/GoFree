"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Category, PostValidity } from "@/lib/types";
import { PostContent } from "@/components/post-content";
import {
  OFFER_TYPES,
  REGIONS,
  REQUIREMENTS,
  STOCK_STATUS,
  TRUST_LEVELS,
  VENDORS,
} from "@/lib/ai";

export type PostFormDefaults = {
  title: string;
  summary: string;
  content: string;
  url: string;
  categoryId: number | null;
  validity: PostValidity;
  expiresAt: Date | null;
  publishedAt: Date | null;
  isFeatured: boolean;
  isDraft: boolean;
  vendor?: string | null;
  offerType?: string | null;
  region?: string | null;
  requirements?: string[];
  value?: string | null;
  code?: string | null;
  riskNote?: string | null;
  tags?: string | null;
  stockStatus?: string;
  trustLevel?: string | null;
  hasReferral?: boolean;
  suffix?: string | null;
  renewalPrice?: string | null;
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

const VALIDITY_LABEL: Record<PostValidity, string> = {
  timed: "限时活动",
  longterm: "长期有效",
  oneshot: "一次性 · 领完即止",
};

type PreviewData = {
  title: string;
  summary: string;
  content: string;
  categoryName: string;
  validity: PostValidity;
  source: "official" | "community";
};

export function PostForm({
  categories,
  defaults,
  action,
  submitLabel,
  cancelHref,
  extra,
  source = "official",
}: {
  categories: Category[];
  defaults: PostFormDefaults;
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  cancelHref: string;
  extra?: ReactNode;
  source?: "official" | "community";
}) {
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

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

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreview(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);

  const openPreview = () => {
    const form = formRef.current;
    if (!form) return;
    const fd = new FormData(form);
    const catId = Number(fd.get("categoryId"));
    const validityRaw = String(fd.get("validity") ?? "timed");
    const validity: PostValidity =
      validityRaw === "longterm" || validityRaw === "oneshot" ? validityRaw : "timed";
    setPreview({
      title: String(fd.get("title") ?? "").trim() || "（未填写标题）",
      summary: String(fd.get("summary") ?? "").trim(),
      content: String(fd.get("content") ?? "").trim() || "（未填写正文）",
      categoryName: categories.find((c) => c.id === catId)?.name ?? "未选分类",
      validity,
      source,
    });
  };

  return (
    <>
      <form
        ref={formRef}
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
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="expiresAt" className="block text-[14px] font-medium">
              截止时间 <span className="font-normal text-ink-3">（限时类型，北京时间）</span>
            </label>
            <input
              id="expiresAt"
              name="expiresAt"
              type="datetime-local"
              defaultValue={toLocalInput(defaults.expiresAt)}
              className="field mt-1.5"
            />
            <p className="mt-1 text-[12px] text-ink-3">限时类型不填截止时间时，会自动按「长期有效」发布</p>
          </div>
          <div>
            <label htmlFor="publishedAt" className="block text-[14px] font-medium">
              上线时间 <span className="font-normal text-ink-3">（留空立即上线，填未来时间则定时上线）</span>
            </label>
            <input
              id="publishedAt"
              name="publishedAt"
              type="datetime-local"
              defaultValue={toLocalInput(defaults.publishedAt)}
              className="field mt-1.5"
            />
          </div>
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
        <details className="border border-line-strong bg-paper px-4 py-3" open={Boolean(defaults.vendor || defaults.offerType || defaults.value)}>
          <summary className="cursor-pointer text-[14px] font-medium">
            AI / 域名羊毛信息 <span className="font-normal text-ink-3">（选填）</span>
          </summary>
          <div className="mt-4 space-y-5">
            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="vendor" className="block text-[13px] font-medium">
                  厂商 / 平台
                </label>
                <input
                  id="vendor"
                  name="vendor"
                  list="admin-vendor-suggestions"
                  maxLength={40}
                  defaultValue={defaults.vendor ?? ""}
                  placeholder="如 OpenAI、Namecheap"
                  className="field mt-1.5"
                />
                <datalist id="admin-vendor-suggestions">
                  {VENDORS.map((v) => (
                    <option key={v} value={v} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="offerType" className="block text-[13px] font-medium">
                  优惠类型
                </label>
                <select id="offerType" name="offerType" defaultValue={defaults.offerType ?? ""} className="field mt-1.5">
                  <option value="">不适用</option>
                  {Object.entries(OFFER_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="region" className="block text-[13px] font-medium">
                  地区限制
                </label>
                <select id="region" name="region" defaultValue={defaults.region ?? ""} className="field mt-1.5">
                  <option value="">不确定</option>
                  {Object.entries(REGIONS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="value" className="block text-[13px] font-medium">
                  额度 / 价值
                </label>
                <input id="value" name="value" maxLength={60} defaultValue={defaults.value ?? ""} placeholder="如：$5 API 赠金" className="field mt-1.5" />
              </div>
              <div>
                <label htmlFor="code" className="block text-[13px] font-medium">
                  兑换码 / 优惠码
                </label>
                <input id="code" name="code" maxLength={120} defaultValue={defaults.code ?? ""} className="field mt-1.5 font-mono text-[13px]" />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="suffix" className="block text-[13px] font-medium">
                  域名后缀 <span className="font-normal text-ink-3">（域名类填写）</span>
                </label>
                <input id="suffix" name="suffix" maxLength={30} defaultValue={defaults.suffix ?? ""} placeholder="如 .me / .tech / 免费子域名" className="field mt-1.5 font-mono text-[13px]" />
              </div>
              <div>
                <label htmlFor="renewalPrice" className="block text-[13px] font-medium">
                  续费价格 <span className="font-normal text-ink-3">（域名类填写）</span>
                </label>
                <input id="renewalPrice" name="renewalPrice" maxLength={80} defaultValue={defaults.renewalPrice ?? ""} placeholder="如：首年免费，续费 ¥69/年" className="field mt-1.5" />
              </div>
            </div>
            <fieldset>
              <legend className="text-[13px] font-medium">参与门槛</legend>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
                {Object.entries(REQUIREMENTS).map(([k, v]) => (
                  <label key={k} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      name="requirements"
                      value={k}
                      defaultChecked={defaults.requirements?.includes(k)}
                    />
                    {v}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="tags" className="block text-[13px] font-medium">
                  标签 <span className="font-normal text-ink-3">（逗号分隔）</span>
                </label>
                <input id="tags" name="tags" maxLength={100} defaultValue={defaults.tags ?? ""} placeholder="免费额度,API,学生" className="field mt-1.5" />
              </div>
              <div>
                <label htmlFor="riskNote" className="block text-[13px] font-medium">
                  风险提示
                </label>
                <input id="riskNote" name="riskNote" maxLength={300} defaultValue={defaults.riskNote ?? ""} placeholder="需绑卡、自动续费、可能封号" className="field mt-1.5" />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="stockStatus" className="block text-[13px] font-medium">
                  库存状态
                </label>
                <select id="stockStatus" name="stockStatus" defaultValue={defaults.stockStatus ?? "available"} className="field mt-1.5">
                  {Object.entries(STOCK_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="trustLevel" className="block text-[13px] font-medium">
                  可信度
                </label>
                <select id="trustLevel" name="trustLevel" defaultValue={defaults.trustLevel ?? ""} className="field mt-1.5">
                  <option value="">未标注</option>
                  {Object.entries(TRUST_LEVELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-[13px]">
              <input type="checkbox" name="hasReferral" defaultChecked={defaults.hasReferral} />
              链接含邀请码 / 返利参数（前台会提示）
            </label>
          </div>
        </details>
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
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" name="isFeatured" defaultChecked={defaults.isFeatured} />
            设为编辑精选（首页精选区最多展示 2 条）
          </label>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" name="isDraft" defaultChecked={defaults.isDraft} />
            存为草稿（前台不展示，可稍后发布）
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
          <button type="submit" className="btn-primary h-10 px-6 text-[14px]">
            {submitLabel}
          </button>
          <button
            type="button"
            onClick={openPreview}
            className="h-10 border border-ink/30 px-4 text-[13px] transition-colors hover:border-ink"
          >
            预览效果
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

      {preview && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-ink/50 px-4 py-8"
          role="dialog"
          aria-modal="true"
          aria-label="前台效果预览"
          onClick={() => setPreview(null)}
        >
          <div
            className="mx-auto max-w-2xl border border-line-strong bg-paper px-5 py-6 shadow-[0_8px_24px_rgba(23,24,26,.2)] sm:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-[12px] text-ink-3">前台详情页预览（未保存内容）</span>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="text-[13px] text-ink-2 hover:text-ink"
              >
                关闭预览
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span className="tag">{preview.categoryName}</span>
              <span className={preview.source === "official" ? "tag tag-official" : "tag"}>
                {preview.source === "official" ? "官方" : "网友提交"}
              </span>
              <span className="verified">✓ 已审</span>
              <span className="tag">{VALIDITY_LABEL[preview.validity]}</span>
            </div>
            <h1 className="mt-2 text-[22px] font-bold leading-[1.35]">{preview.title}</h1>
            {preview.summary && (
              <div className="mt-4 border-l-4 border-warn bg-warn-soft px-4 py-3">
                <p className="text-[11px] font-semibold tracking-[0.15em] text-warn">一句话结论</p>
                <p className="mt-1 text-[14px] leading-[1.7] text-ink">{preview.summary}</p>
              </div>
            )}
            <div className="mt-5 border-t border-line pt-4">
              <PostContent content={preview.content} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
