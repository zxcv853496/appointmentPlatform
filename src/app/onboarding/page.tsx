import { redirect } from "next/navigation";
import { Notice } from "@/components/Notice";
import { requireUser } from "@/lib/auth";
import { codeFromError } from "@/lib/messages";

async function createProvider(formData: FormData) {
  "use server";
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("providers").insert({
    id: userId,
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    display_name: String(formData.get("display_name") ?? "").trim(),
  });
  if (error) redirect(`/onboarding?error=${codeFromError(error)}`);
  redirect("/dashboard/services");
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { supabase, userId } = await requireUser();
  const { data: existing } = await supabase.from("providers").select("id").eq("id", userId).maybeSingle();
  if (existing) redirect("/dashboard");

  const { error } = await searchParams;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <main className="container">
      <h1>設定你的預約連結</h1>
      <Notice code={error} />
      <form action={createProvider} className="stack card">
        <label>
          顯示名稱（預約頁標題）
          <input name="display_name" required maxLength={50} placeholder="Amy 美甲工作室" />
        </label>
        <label>
          預約網址
          <span className="row">
            <span className="muted">{site}/</span>
            <input
              name="slug"
              required
              pattern="[a-z0-9][a-z0-9\-]{1,30}[a-z0-9]"
              title="3–32 個字元，只能用小寫英文、數字、連字號，開頭結尾不能是連字號"
              placeholder="amy-nail"
            />
          </span>
        </label>
        <p className="muted">建立後可以在設定頁修改，但改了之後舊連結會失效。</p>
        <button type="submit">建立</button>
      </form>
    </main>
  );
}
