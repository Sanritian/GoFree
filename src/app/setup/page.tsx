import type { ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { isSetupRequired } from "@/lib/admins";
import { SetupForm } from "./setup-form";

export const metadata = { title: "初始化站点" };

function SetupShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <div className="flex items-center gap-2.5">
        <span className="h-6 w-2.5 bg-brand" aria-hidden="true" />
        <h1 className="font-serif text-[22px] font-bold tracking-[0.1em]">
          初始化站点
        </h1>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-3">
        首次部署：创建第一个后台管理员账号
      </p>
      <div className="mt-6 border border-line-strong bg-surface px-5 py-6">
        {children}
      </div>
    </main>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={
        <SetupShell>
          <p className="text-[13px] text-ink-3">检查初始化状态…</p>
        </SetupShell>
      }
    >
      <SetupContent />
    </Suspense>
  );
}

async function SetupContent() {
  await connection();
  if (!(await isSetupRequired())) redirect("/admin/login");
  return (
    <SetupShell>
      <SetupForm />
    </SetupShell>
  );
}
