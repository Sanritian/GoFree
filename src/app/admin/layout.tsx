export const metadata = { title: "审核后台" };

/** 后台：白底灰线系统 UI，不做品牌化处理 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900">
      {children}
    </div>
  );
}
