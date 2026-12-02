import { logout } from "@/app/auth/actions";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { after } from "next/server";
import { requireProvider } from "@/lib/auth";
import { notifyProvider } from "@/lib/notify";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, provider } = await requireProvider();
  // No scheduler: cancel this provider's overdue unpaid bookings on each visit.
  const { data: expired } = await supabase.rpc("expire_my_unpaid");
  const tokens = (expired as string[] | null) ?? [];
  if (tokens.length) after(() => Promise.all(tokens.map((t) => notifyProvider("expired", t))));
  return (
    <DashboardShell displayName={provider.display_name} slug={provider.slug} logoutAction={logout}>
      {children}
    </DashboardShell>
  );
}
