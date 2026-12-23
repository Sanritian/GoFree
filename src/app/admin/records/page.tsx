import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireSession } from "@/lib/auth";
import { AdminNav } from "../admin-nav";
import { AdminSkeleton } from "@/components/skeleton";
import { HistorySection } from "./history-section";
import { LogsSection } from "./logs-section";
import { StatsSection } from "./stats-section";
import { FeedbacksSection } from "./feedbacks-section";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const TABS = [
  { key: "history", label: "审核历史" },
  { key: "logs", label: "操作日志" },
  { key: "stats", label: "数据统计" },
  { key: "feedbacks", label: "纠错反馈" },
] as const;

export default function AdminRecordsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <RecordsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RecordsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireSession();
  const sp = await searchParams;
  const raw = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const tab = TABS.some((t) => t.key === raw) ? (raw as string) : "history";

  return (
    <>
      <AdminNav active="records" />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-center gap-5 text-[14px]">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/records?tab=${t.key}`}
              className={`inline-flex h-8 items-center border-b-2 ${
                tab === t.key
                  ? "border-brand font-semibold text-ink"
                  : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <h1 className="mt-4 font-serif text-[22px] font-bold">
          {TABS.find((t) => t.key === tab)?.label}
        </h1>
        <div className="mt-4">
          {tab === "history" && <HistorySection />}
          {tab === "logs" && <LogsSection />}
          {tab === "stats" && <StatsSection />}
          {tab === "feedbacks" && <FeedbacksSection />}
        </div>
      </main>
    </>
  );
}
