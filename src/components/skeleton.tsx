function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-line ${className}`} aria-hidden="true" />;
}

export function HomeSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8" aria-busy="true" aria-label="加载中">
      <div className="lg:grid lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-8">
          <Bar className="mb-4 h-10 w-full" />
          <div className="mb-6 border border-line p-4">
            <Bar className="h-4 w-24" />
            <Bar className="mt-3 h-5 w-4/5" />
            <Bar className="mt-2 h-4 w-3/5" />
          </div>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-3 border-b border-line py-3">
              <Bar className="mt-1 h-4 w-10 shrink-0" />
              <div className="flex-1">
                <Bar className="h-3 w-24" />
                <Bar className="mt-2 h-4 w-11/12" />
                <Bar className="mt-2 h-3 w-32" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden lg:col-span-4 lg:block">
          <Bar className="h-5 w-32" />
          <Bar className="mt-4 h-4 w-full" />
          <Bar className="mt-2 h-4 w-5/6" />
          <Bar className="mt-2 h-4 w-4/6" />
        </div>
      </div>
    </main>
  );
}

export function DetailSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8" aria-busy="true" aria-label="加载中">
      <div className="lg:grid lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-8">
          <Bar className="h-4 w-32" />
          <Bar className="mt-4 h-4 w-40" />
          <Bar className="mt-3 h-7 w-11/12" />
          <Bar className="mt-2 h-7 w-2/3" />
          <Bar className="mt-4 h-10 w-full" />
          <Bar className="mt-5 h-16 w-full" />
          <Bar className="mt-5 h-4 w-full" />
          <Bar className="mt-2 h-4 w-10/12" />
          <Bar className="mt-2 h-4 w-9/12" />
        </div>
        <div className="mt-8 lg:col-span-4 lg:mt-0">
          <Bar className="h-40 w-full" />
        </div>
      </div>
    </main>
  );
}

export function NarrowSkeleton() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8" aria-busy="true" aria-label="加载中">
      <Bar className="h-7 w-40" />
      <Bar className="mt-3 h-4 w-3/4" />
      <Bar className="mt-6 h-10 w-full" />
      <Bar className="mt-4 h-10 w-full" />
      <Bar className="mt-4 h-28 w-full" />
      <Bar className="mt-4 h-10 w-28" />
    </main>
  );
}

export function AdminSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6" aria-busy="true" aria-label="加载中">
      <Bar className="h-7 w-36" />
      <Bar className="mt-4 h-10 w-full" />
      <Bar className="mt-3 h-10 w-full" />
      <Bar className="mt-3 h-10 w-full" />
      <Bar className="mt-3 h-10 w-full" />
    </div>
  );
}
