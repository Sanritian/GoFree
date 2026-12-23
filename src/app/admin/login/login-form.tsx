"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions/auth";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    login,
    null,
  );
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="username" className="block text-[13px] font-medium">
          用户名
        </label>
        <input
          id="username"
          name="username"
          required
          autoComplete="username"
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
          autoComplete="current-password"
          className="field mt-1.5"
        />
      </div>
      {state?.error && (
        <p role="alert" className="border border-brand/30 bg-brand-soft px-3 py-2 text-[13px] text-brand-dark">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-primary h-10 w-full text-[14px] disabled:opacity-60"
      >
        {pending ? "登录中…" : "登录"}
      </button>
    </form>
  );
}
