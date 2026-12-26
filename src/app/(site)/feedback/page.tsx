import { Suspense } from "react";
import { NarrowSkeleton } from "@/components/skeleton";
import { MaintenanceScreen } from "@/components/maintenance";
import { getSettings } from "@/lib/settings";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getPublishedPosts } from "@/lib/posts";
import { isSetupRequired } from "@/lib/admins";
import { FeedbackForm } from "@/components/feedback-form";

export const metadata = { title: "纠错反馈" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function FeedbackPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <NarrowSkeleton />
      }
    >
      <FeedbackContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FeedbackContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  if (await isSetupRequired()) redirect("/setup");
  const settings = await getSettings();
  if (settings.maintenanceMode === "1") {
    return <MaintenanceScreen message={settings.maintenanceMessage} />;
  }
  const sp = await searchParams;
  const raw = Array.isArray(sp.post) ? sp.post[0] : sp.post;
  const postId = raw && Number.isInteger(Number(raw)) ? Number(raw) : null;
  const posts = await getPublishedPosts({ includeExpired: true, limit: 60 });
  const options = posts.map((p) => ({ id: p.id, title: p.title }));
  const defaultPostId = postId && options.some((p) => p.id === postId) ? postId : null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="font-serif text-[24px] font-bold">纠错反馈</h1>
      <p className="mt-1.5 text-[14px] text-ink-2">
        活动提前结束、链接失效、规则变了，都欢迎告诉我们。核实后会更新线报状态。
      </p>
      <div className="mt-6 border border-line-strong bg-surface px-4 py-5 sm:px-6">
        <FeedbackForm posts={options} defaultPostId={defaultPostId} />
      </div>
    </main>
  );
}
