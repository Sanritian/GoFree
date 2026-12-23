import { LoginForm } from "./login-form";

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <div className="flex items-center gap-2.5">
        <span className="h-6 w-2.5 bg-brand" aria-hidden="true" />
        <h1 className="font-serif text-[22px] font-bold tracking-[0.1em]">
          审核后台
        </h1>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-3">仅限站内编辑使用</p>
      <div className="mt-6 border border-line-strong bg-surface px-5 py-6">
        <LoginForm />
      </div>
    </main>
  );
}
