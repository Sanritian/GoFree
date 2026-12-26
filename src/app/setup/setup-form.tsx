"use client";

import { useActionState } from "react";
import Link from "next/link";
import { setupAdmin, type SetupState } from "@/app/actions/auth";

export function SetupForm() {
  const [state, formAction, pending] = useActionState<SetupState, FormData>(
    setupAdmin,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="username" className="block text-[13px] font-medium">
          管理员用户名
        </label>
        <input
          id="username"
          name="username"
          required
          minLength={2}
          maxLength={32}
          autoComplete="username"
          autoFocus
          className="field mt-1.5"
        />
      </div>
      <div>
        <label htmlFor="password" className="block text-[13px] font-medium">
          密码
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          className="field mt-1.5"
        />
        <p className="mt-1 text-[12px] text-ink-3">至少 8 位，请妥善保存。</p>
      </div>
      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-[13px] font-medium"
        >
          确认密码
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          className="field mt-1.5"
        />
      </div>
      {state?.error && (
        <div
          role="alert"
          className="border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark"
        >
          <p>{state.error}</p>
          <p className="mt-1">
            <Link href="/admin/login" className="underline hover:text-ink">
              已有管理员？前往登录
            </Link>
          </p>
        </div>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-primary h-10 w-full text-[14px] disabled:opacity-60"
      >
        {pending ? "创建中…" : "创建管理员并继续"}
      </button>
    </form>
  );
}
