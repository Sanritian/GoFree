import { Suspense } from "react";
import Link from "next/link";
import { NarrowSkeleton } from "@/components/skeleton";
import { MaintenanceScreen } from "@/components/maintenance";
import { getSettings } from "@/lib/settings";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCategories } from "@/lib/categories";
import { isSetupRequired } from "@/lib/admins";
import { SubmitForm } from "@/components/submit-form";

export const metadata = { title: "提交线报" };

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <NarrowSkeleton />
      }
    >
      <SubmitContent />
    </Suspense>
  );
}

async function SubmitContent() {
  await connection();
  if (await isSetupRequired()) redirect("/setup");
  const settings = await getSettings();
  if (settings.maintenanceMode === "1") {
    return <MaintenanceScreen message={settings.maintenanceMessage} />;
  }
  const categories = await getCategories();

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="font-serif text-[24px] font-bold">提交线报</h1>
      <p className="mt-1.5 text-[14px] text-ink-2">
        提交后通常 30 分钟内完成人工审核。通过后立即上线，并标注「已审」。
      </p>

      <section className="mt-5 border border-line-strong bg-surface px-4 py-4 sm:px-5">
        <h2 className="text-[13px] font-semibold text-ink">
          以下内容不会被收录，请勿提交：
        </h2>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-[1.6] text-ink-2">
          <li className="flex gap-2">
            <span className="shrink-0 text-brand">—</span>
            <span>需要先付费、拉人头才能享受的「优惠」</span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 text-brand">—</span>
            <span>要求下载来源不明 App，或填写过多个人信息</span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 text-brand">—</span>
            <span>付费推广、与优惠无关的内容（含邀请码的链接请在说明里注明）</span>
          </li>
        </ul>
      </section>

      <div className="mt-6">
        {settings.submissionsEnabled === "0" ? (
          <div className="border border-warn/30 bg-warn-soft px-5 py-6 text-center">
            <p className="font-serif text-[18px] font-bold text-warn">暂时暂停网友提交</p>
            <p className="mt-2 text-[13px] leading-[1.7] text-ink-2">
              目前不接受新的线报提交，恢复后会在这里开放。可以先回首页看看已发布的线报。
            </p>
            <Link href="/" className="btn-secondary mt-4 h-10 px-5 text-[13px]">
              返回首页
            </Link>
          </div>
        ) : (
          <SubmitForm categories={categories} />
        )}
      </div>
    </main>
  );
}
