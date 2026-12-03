"use server";

import { after } from "next/server";
import { requireProvider } from "@/lib/auth";
import { renderEmail, sendEmail } from "@/lib/email";
import { codeFromError, type NoticeCode } from "@/lib/messages";

export type FeedbackResult = { ok: true } | { ok: false; code: NoticeCode };

/** Feedback from the dashboard: stored in public.feedback and emailed to the site owner. */
export async function sendFeedback(formData: FormData): Promise<FeedbackResult> {
  const { supabase, provider } = await requireProvider();
  const message = String(formData.get("message") ?? "").trim();
  const contact = String(formData.get("contact") ?? "").trim() || null;
  if (!message || message.length > 2000 || (contact && contact.length > 100)) return { ok: false, code: "invalid_input" };

  const { error } = await supabase.from("feedback").insert({ provider_id: provider.id, message, contact });
  if (error) return { ok: false, code: codeFromError(error) };

  after(() => notifyOwner({ name: provider.display_name, slug: provider.slug, message, contact }));
  return { ok: true };
}

/** Tells the site owner (ADMIN_EMAIL) about new feedback. Owner-only, so Chinese only. */
async function notifyOwner(entry: { name: string; slug: string; message: string; contact: string | null }) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) return;
  try {
    const { html, text } = renderEmail({
      brand: "約好",
      title: "收到新的意見回饋",
      intro: "工作者從後台送出了意見回饋，全部回饋可以到 Supabase 的 feedback 資料表查看。",
      rows: [
        ["工作者", `${entry.name}（/${entry.slug}）`],
        ["聯絡方式", entry.contact || "—"],
        ["內容", entry.message],
      ],
      footer: "這封信由「約好」自動寄出。",
    });
    await sendEmail({ to, subject: `意見回饋：${entry.name}`, html, text });
  } catch (error) {
    console.error("[feedback] notify owner:", error instanceof Error ? error.message : error);
  }
}
