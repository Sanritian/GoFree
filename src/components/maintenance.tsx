/** 维护模式页面（后台开启维护模式时前台显示） */
export function MaintenanceScreen({ message }: { message: string }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <div className="flex items-center gap-2.5">
        <span className="h-6 w-2.5 bg-brand" aria-hidden="true" />
        <h1 className="font-serif text-[24px] font-bold tracking-[0.1em]">站点维护中</h1>
      </div>
      <p className="mt-4 text-[14px] leading-[1.8] text-ink-2">
        {message || "本站正在维护，稍后恢复访问。"}
      </p>
      <p className="mt-6 text-[12px] text-ink-3">维护期间后台不受影响，管理员可正常登录处理。</p>
    </main>
  );
}
