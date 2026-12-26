import type { ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isSetupRequired } from "@/lib/admins";
import { LoginForm } from "./login-form";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function LoginShell({ children }: { children?: ReactNode }) {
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
        {children ?? (
          <p className="text-[13px] text-ink-3" aria-busy="true">
            加载中…
          </p>
        )}
      </div>
    </main>
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<LoginShell />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  if (await isSetupRequired()) redirect("/setup");
  if (await getSession()) redirect("/admin");
  const sp = await searchParams;
  const setupDone = sp.setup === "1";

  return (
    <LoginShell>
      {setupDone && (
        <p
          role="status"
          className="mb-4 border border-ok/25 bg-ok-soft px-3 py-2 text-[13px] text-ok"
        >
          初始化完成，请使用刚创建的管理员账号登录。
        </p>
      )}
      <LoginForm />
    </LoginShell>
  );
}
