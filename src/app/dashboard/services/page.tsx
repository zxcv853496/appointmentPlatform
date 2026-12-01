import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Notice } from "@/components/Notice";
import { requireProvider } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";
import { PAYMENT_MODE_LABEL, type PaymentMode, type Service } from "@/lib/types";

async function createService(formData: FormData) {
  "use server";
  const { supabase, provider } = await requireProvider();
  const mode = String(formData.get("payment_mode")) as PaymentMode;
  const { error } = await supabase.from("services").insert({
    provider_id: provider.id,
    name: String(formData.get("name") ?? "").trim(),
    duration_minutes: Number(formData.get("duration_minutes")),
    price: Number(formData.get("price")),
    payment_mode: mode,
    deposit_amount: mode === "deposit" ? Number(formData.get("deposit_amount")) || null : null,
  });
  if (error) redirect(`/dashboard/services?error=${codeFromError(error)}`);
  revalidatePath("/dashboard/services");
}

async function toggleService(formData: FormData) {
  "use server";
  const { supabase } = await requireProvider();
  await supabase
    .from("services")
    .update({ is_active: formData.get("is_active") === "true" })
    .eq("id", String(formData.get("id")));
  revalidatePath("/dashboard/services");
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { supabase } = await requireProvider();
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .order("created_at")
    .returns<Service[]>();

  return (
    <main>
      <h1>服務項目</h1>
      <Notice code={error} />

      {services?.map((s) => (
        <div key={s.id} className="card row">
          <div style={{ flex: 1 }}>
            <strong>{s.name}</strong> {!s.is_active && <span className="badge">已下架</span>}
            <div className="muted">
              {s.duration_minutes} 分鐘 · NT${s.price} · {PAYMENT_MODE_LABEL[s.payment_mode]}
              {s.payment_mode === "deposit" && ` NT$${s.deposit_amount}`}
            </div>
          </div>
          <form action={toggleService}>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="is_active" value={String(!s.is_active)} />
            <button type="submit" className="secondary">
              {s.is_active ? "下架" : "上架"}
            </button>
          </form>
        </div>
      ))}
      {!services?.length && <p className="muted">還沒有服務項目，先新增一個吧。</p>}

      <h2>新增服務</h2>
      <form action={createService} className="stack card">
        <label>
          名稱
          <input name="name" required maxLength={50} placeholder="手部單色凝膠" />
        </label>
        <div className="row">
          <label>
            時長（分鐘）
            <input name="duration_minutes" type="number" required min={5} max={720} step={5} defaultValue={60} />
          </label>
          <label>
            金額（NT$）
            <input name="price" type="number" required min={0} defaultValue={0} />
          </label>
        </div>
        <div className="row">
          <label>
            付款方式
            <select name="payment_mode" defaultValue="deposit">
              <option value="none">不收</option>
              <option value="deposit">收訂金</option>
              <option value="full">收全額</option>
            </select>
          </label>
          <label>
            訂金金額（收訂金時填）
            <input name="deposit_amount" type="number" min={1} />
          </label>
        </div>
        <button type="submit">新增</button>
      </form>
    </main>
  );
}
