"use client";

import { useActionState, useState } from "react";
import { createFeedback, type FeedbackResult } from "@/app/actions/feedback";

type PostOption = { id: number; title: string };
type State = FeedbackResult | null;

const KINDS: { value: string; label: string }[] = [
  { value: "ended", label: "活动提前结束" },
  { value: "broken", label: "链接失效 / 打不开" },
  { value: "changed", label: "规则变了" },
  { value: "other", label: "其他问题" },
];

function FormInner({
  posts,
  defaultPostId,
  onReset,
}: {
  posts: PostOption[];
  defaultPostId: number | null;
  onReset: () => void;
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const postRaw = String(formData.get("postId") ?? "");
      const postId = postRaw ? Number(postRaw) : null;
      return createFeedback({
        postId: postId && Number.isInteger(postId) ? postId : null,
        kind: String(formData.get("kind") ?? "other"),
        message: String(formData.get("message") ?? ""),
        contact: String(formData.get("contact") ?? ""),
      });
    },
    null,
  );

  if (state?.ok) {
    return (
      <div className="border border-ok/25 bg-ok-soft px-5 py-8 text-center">
        <p className="font-serif text-[20px] font-bold text-ok">已收到反馈</p>
        <p className="mt-2 text-[14px] leading-[1.7] text-ink-2">
          感谢你的提醒，我们会尽快核实并更新线报状态。
        </p>
        <button
          type="button"
          onClick={onReset}
          className="btn-secondary mt-5 h-10 px-5 text-[14px]"
        >
          再反馈一条
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="postId" className="block text-[14px] font-medium">
          相关线报 <span className="font-normal text-ink-3">（选填）</span>
        </label>
        <select
          id="postId"
          name="postId"
          defaultValue={defaultPostId ? String(defaultPostId) : ""}
          className="field mt-1.5"
        >
          <option value="">不指定具体线报</option>
          {posts.map((p) => (
            <option key={p.id} value={p.id}>
              #{p.id} {p.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="kind" className="block text-[14px] font-medium">
          问题类型
        </label>
        <select id="kind" name="kind" defaultValue="ended" className="field mt-1.5">
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="message" className="block text-[14px] font-medium">
          具体说明 <span className="text-brand">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          maxLength={500}
          placeholder="例如：活动页面显示已结束 / 链接跳转到首页 / 满减门槛变成了 200 元"
          className="field mt-1.5 resize-y"
        />
      </div>
      <div>
        <label htmlFor="contact" className="block text-[14px] font-medium">
          联系方式 <span className="font-normal text-ink-3">（选填，不会公开）</span>
        </label>
        <input
          id="contact"
          name="contact"
          maxLength={50}
          placeholder="需要回访时使用"
          className="field mt-1.5"
        />
      </div>
      {state && !state.ok && (
        <p
          role="alert"
          aria-live="polite"
          className="border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark"
        >
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-primary h-10 px-6 text-[14px] disabled:opacity-60"
      >
        {pending ? "提交中…" : "提交反馈"}
      </button>
    </form>
  );
}

export function FeedbackForm({
  posts,
  defaultPostId,
}: {
  posts: PostOption[];
  defaultPostId: number | null;
}) {
  const [attempt, setAttempt] = useState(0);
  return (
    <FormInner
      key={attempt}
      posts={posts}
      defaultPostId={defaultPostId}
      onReset={() => setAttempt((n) => n + 1)}
    />
  );
}
