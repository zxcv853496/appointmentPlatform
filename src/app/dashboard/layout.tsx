import Link from "next/link";
import { logout } from "@/app/auth/actions";
import { requireProvider } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { provider } = await requireProvider();
  return (
    <div className="container wide">
      <nav className="top">
        <strong>{provider.display_name}</strong>
        <Link href="/dashboard">預約</Link>
        <Link href="/dashboard/services">服務項目</Link>
        <Link href="/dashboard/settings">設定</Link>
        <Link href={`/${provider.slug}`} target="_blank">
          我的預約頁 ↗
        </Link>
        <span className="spacer" />
        <form action={logout}>
          <button type="submit" className="secondary">
            登出
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
