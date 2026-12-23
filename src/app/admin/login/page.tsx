import { LoginForm } from "./login-form";

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="text-xl font-bold">审核后台登录</h1>
      <p className="mt-1 text-sm text-neutral-500">仅限站内编辑使用</p>
      <div className="mt-6">
        <LoginForm />
      </div>
    </main>
  );
}
