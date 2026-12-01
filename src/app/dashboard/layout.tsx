import { logout } from "@/app/auth/actions";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requireProvider } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { provider } = await requireProvider();
  return (
    <DashboardShell displayName={provider.display_name} slug={provider.slug} logoutAction={logout}>
      {children}
    </DashboardShell>
  );
}
