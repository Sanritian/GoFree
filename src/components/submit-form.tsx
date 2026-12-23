"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createSubmission } from "@/app/actions/submissions";
import type { Category } from "@/lib/types";
import { toast } from "./toast";
import { OFFER_TYPES, REGIONS, REQUIREMENTS, VENDORS } from "@/lib/ai";

type SubmitState = { ok: boolean; error?: string; id?: number } | null;

const initialState: SubmitState = null;
const DRAFT_KEY = "gofree_submit_draft";
const DRAFT_FIELDS = ["url", "title", "categorySlug", "validity", "content", "nickname", "contact"] as const;

function SubmitFormInner({
  categories,
  onReset,
}: {
  categories: Category[];
  onReset: () => void;
}) {
  const startedAt = useRef<number>(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    // 恢复草稿
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw && formRef.current) {
        const draft = JSON.parse(raw) as Record<string, string>;
        for (const name of DRAFT_FIELDS) {
          const el = formRef.current.elements.namedItem(name);
          if (el && typeof draft[name] === "string" && draft[name]) {
            (el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value = draft[name];
          }
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const saveDraft = () => {
    if (!formRef.current) return;
    try {
      const draft: Record<string, string> = {};
      for (const name of DRAFT_FIELDS) {
        const el = formRef.current.elements.namedItem(name);
        if (el) {
          draft[name] = (el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
        }
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  };

  const [state, formAction, pending] = useActionState(
    async (_prev: SubmitState, formData: FormData): Promise<SubmitState> => {
      const input = {
        url: String(formData.get("url") ?? "").trim(),
        title: String(formData.get("title") ?? "").trim(),
        categorySlug: String(formData.get("categorySlug") ?? ""),
        validity: String(formData.get("validity") ?? "timed"),
        content: String(formData.get("content") ?? "").trim(),
        nickname: String(formData.get("nickname") ?? "").trim(),
        contact: String(formData.get("contact") ?? "").trim(),
        vendor: String(formData.get("vendor") ?? "").trim(),
        offerType: String(formData.get("offerType") ?? "").trim(),
        region: String(formData.get("region") ?? "").trim(),
        requirements: formData.getAll("requirements").map((v) => String(v)),
        value: String(formData.get("value") ?? "").trim(),
        code: String(formData.get("code") ?? "").trim(),
        riskNote: String(formData.get("riskNote") ?? "").trim(),
        tags: String(formData.get("tags") ?? "")
          .split(/[,，\n]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        hasReferral: formData.get("hasReferral") === "on",
        suffix: String(formData.get("suffix") ?? "").trim(),
        renewalPrice: String(formData.get("renewalPrice") ?? "").trim(),
      };
      const honeypot = String(formData.get("website") ?? "");
      const res = await createSubmission(input, honeypot, startedAt.current);
      if (res.ok) {
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // ignore
        }
        return { ok: true, id: res.id };
      }
      return { ok: false, error: res.error ?? "提交失败，请稍后再试" };
    },
    initialState,
  );

  if (state?.ok) {
    return (
      <div className="border border-ok/25 bg-ok-soft px-5 py-8 text-center">
        <p className="font-serif text-[20px] font-bold text-ok">已提交</p>
        {state.id && (
          <p className="mt-2 text-[14px] text-ink">
            提交编号{" "}
            <span className="font-mono font-semibold">#{state.id}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`#${state.id}`);
                  toast("已复制编号");
                } catch {
                  toast("复制失败，请手动复制");
                }
              }}
              className="ml-2 text-[12px] text-brand underline-offset-2 hover:underline"
            >
              复制编号
            </button>
          </p>
        )}
        <p className="mt-2 text-[14px] leading-[1.7] text-ink-2">
          感谢你的线报！我们会在 30 分钟内完成人工审核，通过后立即上线。
        </p>
        <button
          type="button"
          onClick={onReset}
          className="btn-secondary mt-5 h-10 px-5 text-[14px]"
        >
          再提交一条
        </button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onInput={saveDraft}
      onChange={saveDraft}
      className="space-y-5"
    >
      {/* 蜜罐字段：正常用户看不到，机器人填写后会被静默丢弃 */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="website">网站（请勿填写）</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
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
          inputMode="url"
          placeholder="https://..."
          className="field mt-1.5"
        />
        <p className="mt-1 text-[12px] text-ink-3">请粘贴活动官方页面链接</p>
      </div>

      <div>
        <label htmlFor="title" className="block text-[14px] font-medium">
          活动标题 <span className="text-brand">*</span>
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={40}
          placeholder="在哪、领什么、省多少，例如：招行 App 充话费满 100 减 5 元"
          className="field mt-1.5"
        />
        <p className="mt-1 text-[12px] text-ink-3">最多 40 字，写清「在哪、领什么、省多少」</p>
      </div>

      <div>
        <label htmlFor="categorySlug" className="block text-[14px] font-medium">
          分类 <span className="text-brand">*</span>
        </label>
        <select id="categorySlug" name="categorySlug" required defaultValue="" className="field mt-1.5">
          <option value="" disabled>
            请选择
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="validity" className="block text-[14px] font-medium">
          活动类型
        </label>
        <select id="validity" name="validity" defaultValue="timed" className="field mt-1.5">
          <option value="timed">限时活动（有截止时间）</option>
          <option value="longterm">长期有效（没有固定截止时间）</option>
          <option value="oneshot">一次性（领完即止，没有固定截止时间）</option>
        </select>
        <p className="mt-1 text-[12px] text-ink-3">
          截止时间可在补充说明里写明，审核时会一并核对
        </p>
      </div>

      <div>
        <label htmlFor="content" className="block text-[14px] font-medium">
          补充说明 <span className="font-normal text-ink-3">（选填）</span>
        </label>
        <textarea
          id="content"
          name="content"
          rows={4}
          maxLength={2000}
          placeholder="怎么参与、有什么门槛、截止时间等"
          className="field mt-1.5 resize-y"
        />
      </div>

      <details className="border border-line-strong bg-surface px-4 py-3">
        <summary className="cursor-pointer text-[14px] font-medium">
          AI / 域名羊毛信息 <span className="font-normal text-ink-3">（选填，AI 大模型、免费域名类线报建议填写）</span>
        </summary>
        <div className="mt-4 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="vendor" className="block text-[13px] font-medium">
                厂商 / 平台
              </label>
              <input
                id="vendor"
                name="vendor"
                list="vendor-suggestions"
                maxLength={40}
                placeholder="如 OpenAI、DeepSeek、Namecheap、Cloudflare"
                className="field mt-1.5"
              />
              <datalist id="vendor-suggestions">
                {VENDORS.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="offerType" className="block text-[13px] font-medium">
                优惠类型
              </label>
              <select id="offerType" name="offerType" defaultValue="" className="field mt-1.5">
                <option value="">不适用 / 不确定</option>
                {Object.entries(OFFER_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="region" className="block text-[13px] font-medium">
                地区限制
              </label>
              <select id="region" name="region" defaultValue="" className="field mt-1.5">
                <option value="">不确定</option>
                {Object.entries(REGIONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="value" className="block text-[13px] font-medium">
                额度 / 价值
              </label>
              <input
                id="value"
                name="value"
                maxLength={60}
                placeholder="如：$5 API 赠金 / 100 万 tokens"
                className="field mt-1.5"
              />
            </div>
          </div>
          <fieldset>
            <legend className="text-[13px] font-medium">参与门槛</legend>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
              {Object.entries(REQUIREMENTS).map(([k, v]) => (
                <label key={k} className="flex items-center gap-1.5">
                  <input type="checkbox" name="requirements" value={k} />
                  {v}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="suffix" className="block text-[13px] font-medium">
                域名后缀 <span className="font-normal text-ink-3">（域名类填写）</span>
              </label>
              <input
                id="suffix"
                name="suffix"
                maxLength={30}
                placeholder="如 .me / .tech / 免费子域名"
                className="field mt-1.5 font-mono text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="renewalPrice" className="block text-[13px] font-medium">
                续费价格 <span className="font-normal text-ink-3">（域名类填写）</span>
              </label>
              <input
                id="renewalPrice"
                name="renewalPrice"
                maxLength={80}
                placeholder="如：首年免费，续费 ¥69/年"
                className="field mt-1.5"
              />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="code" className="block text-[13px] font-medium">
                兑换码 / 优惠码
              </label>
              <input
                id="code"
                name="code"
                maxLength={120}
                placeholder="没有可不填"
                className="field mt-1.5 font-mono text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="tags" className="block text-[13px] font-medium">
                标签 <span className="font-normal text-ink-3">（逗号分隔）</span>
              </label>
              <input
                id="tags"
                name="tags"
                maxLength={100}
                placeholder="如：免费额度,API,学生"
                className="field mt-1.5"
              />
            </div>
          </div>
          <div>
            <label htmlFor="riskNote" className="block text-[13px] font-medium">
              风险提示
            </label>
            <input
              id="riskNote"
              name="riskNote"
              maxLength={300}
              placeholder="如：需绑卡、自动续费、可能封号、数据可能用于训练"
              className="field mt-1.5"
            />
          </div>
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" name="hasReferral" />
            链接含邀请码 / 返利参数
          </label>
        </div>
      </details>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="nickname" className="block text-[14px] font-medium">
            你的称呼 <span className="font-normal text-ink-3">（选填）</span>
          </label>
          <input
            id="nickname"
            name="nickname"
            type="text"
            maxLength={20}
            placeholder="匿名网友"
            className="field mt-1.5"
          />
        </div>
        <div>
          <label htmlFor="contact" className="block text-[14px] font-medium">
            联系方式 <span className="font-normal text-ink-3">（选填）</span>
          </label>
          <input
            id="contact"
            name="contact"
            type="text"
            maxLength={50}
            placeholder="仅在需要核实时联系你，不会公开"
            className="field mt-1.5"
          />
        </div>
      </div>

      {state && !state.ok && (
        <p
          id="submit-error"
          role="alert"
          aria-live="polite"
          className="border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark"
        >
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          aria-describedby={state && !state.ok ? "submit-error" : undefined}
          className="btn-primary h-10 px-6 text-[14px] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "提交中…" : "提交线报"}
        </button>
        <Link href="/" className="text-[13px] text-ink-3 hover:text-ink">
          返回首页
        </Link>
        <span className="text-[12px] text-ink-3">填写内容会自动暂存在本机，提交成功后清除</span>
      </div>
    </form>
  );
}

/** 用 key 重挂载表单，实现「再提交一条」 */
export function SubmitForm({ categories }: { categories: Category[] }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <SubmitFormInner
      key={attempt}
      categories={categories}
      onReset={() => setAttempt((n) => n + 1)}
    />
  );
}
