import { Suspense } from "react";
import { connection } from "next/server";
import { AdminSkeleton } from "@/components/skeleton";
import { requireSession } from "@/lib/auth";
import { listAdmins } from "@/lib/admins";
import { AdminNav } from "../admin-nav";
import { AccountsManager } from "./accounts-manager";

export const metadata = { title: "账号管理" };

export default function AdminAccountsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminAccountsContent />
    </Suspense>
  );
}

async function AdminAccountsContent() {
  await connection();
  const session = await requireSession();
  const admins = await listAdmins();

  return (
    <>
      <AdminNav active="accounts" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="font-serif text-[22px] font-bold">
          账号管理{" "}
          <span className="text-[14px] font-normal text-ink-3">共 {admins.length} 个</span>
        </h1>
        <p className="mt-1 text-[13px] text-ink-3">
          管理后台管理员账号。至少需要保留一个管理员；修改或重置密码后，该账号已有的登录会话会立即失效。
        </p>
        <AccountsManager
          currentId={session.id}
          admins={admins.map((a) => ({
            id: a.id,
            username: a.username,
            createdAtText: a.createdAt.toLocaleString("zh-CN", {
              timeZone: "Asia/Shanghai",
            }),
          }))}
        />
      </main>
    </>
  );
}
