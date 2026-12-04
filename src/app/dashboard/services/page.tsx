import { ServicesManager } from "@/components/dashboard/ServicesManager";
import { requireProvider } from "@/lib/auth";
import type { Service } from "@/lib/types";

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const { supabase } = await requireProvider();
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .order("created_at")
    .returns<Service[]>();

  // The header lives in ServicesManager so its "Add service" button can open the dialog.
  return <ServicesManager services={services ?? []} editId={edit} />;
}
