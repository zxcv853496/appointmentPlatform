"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { renderEmail, sendEmail } from "@/lib/email";
import { codeFromError } from "@/lib/messages";
import { createClient } from "@/lib/supabase/server";

export async function joinWaitlist(formData: FormData) {
  const supabase = await createClient();
  const entry = {
    p_email: String(formData.get("email") ?? "").trim(),
    p_ig_handle: String(formData.get("ig_handle") ?? "").trim(),
    p_occupation: String(formData.get("occupation") ?? "").trim(),
    p_early_bird: formData.get("early_bird") === "on",
    p_locale: await getLocale(),
  };
  const { error } = await supabase.rpc("join_waitlist", entry);

  if (!error) after(() => notifyOwner(entry));

  // Same message whether or not the email was already listed.
  const q = error ? `error=${codeFromError(error)}` : "notice=waitlist_ok";
  redirect(`/?${q}#waitlist`);
}

/** Tells the site owner (ADMIN_EMAIL) about a new waitlist sign-up. Owner-only, so Chinese only. */
async function notifyOwner(entry: {
  p_email: string;
  p_ig_handle: string;
  p_occupation: string;
  p_early_bird: boolean;
  p_locale: string;
}) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) return;
  try {
    const { html, text } = renderEmail({
      brand: "約好",
      title: "有人加入候補名單",
      intro: "以下是這筆候補名單的資料，完整名單可以到 Supabase 的 waitlist 資料表查看。",
      rows: [
        ["Email", entry.p_email],
        ["IG 帳號", entry.p_ig_handle || "—"],
        ["職業", entry.p_occupation || "—"],
        ["早鳥", entry.p_early_bird ? "是" : "否"],
        ["語系", entry.p_locale],
      ],
      footer: "這封信由「約好」自動寄出。",
    });
    await sendEmail({ to, subject: `候補名單：${entry.p_email}`, html, text });
  } catch (error) {
    console.error("[waitlist] notify owner:", error instanceof Error ? error.message : error);
  }
}
