export const metadata = { title: "审核后台" };

/** 后台：沿用前台纸媒风 token，布局更紧凑 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      {children}
    </div>
  );
}
