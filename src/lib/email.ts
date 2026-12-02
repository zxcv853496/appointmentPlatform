import { Resend } from "resend";

// Email goes through this one module so the provider can be swapped later.
// Until a domain is verified in Resend, the test sender can only deliver to
// the Resend account owner's own address.

const DEFAULT_FROM = "約好 <onboarding@resend.dev>";

export function emailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

export type Email = { to: string; subject: string; html: string; text: string };

export async function sendEmail(email: Email): Promise<void> {
  if (!emailConfigured()) return;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || DEFAULT_FROM,
    to: email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });
  if (error) throw new Error(`email failed: ${error.name} ${error.message}`);
}

// ---------------------------------------------------------------------------
// A single simple layout for every email: title, intro, a details table and a
// button. Inline styles only, since many mail apps strip <style>.
// ---------------------------------------------------------------------------

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type EmailLayout = {
  brand: string;
  title: string;
  intro: string;
  rows: [label: string, value: string][];
  note?: string;
  button?: { label: string; url: string };
  footer: string;
};

export function renderEmail(layout: EmailLayout): { html: string; text: string } {
  const e = escapeHtml;
  const rows = layout.rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#6f625d;white-space:nowrap;vertical-align:top">${e(label)}</td>` +
        `<td style="padding:6px 0;color:#2b2321;font-weight:600">${e(value).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html><html><body style="margin:0;background:#fbf7f5;font-family:-apple-system,'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf7f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e6d6cf;border-radius:16px;overflow:hidden">
<tr><td style="background:#c2416b;color:#ffffff;padding:16px 24px;font-weight:800;font-size:18px">${e(layout.brand)}</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 8px;font-size:20px;color:#2b2321">${e(layout.title)}</h1>
<p style="margin:0 0 16px;color:#5c4d48;line-height:1.6">${e(layout.intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-top:1px solid #f0e6e1;border-bottom:1px solid #f0e6e1;margin:0 0 16px;font-size:15px">${rows}</table>
${layout.note ? `<p style="margin:0 0 16px;color:#5c4d48;line-height:1.6;background:#fdf1f5;border-radius:10px;padding:12px">${e(layout.note)}</p>` : ""}
${layout.button ? `<a href="${e(layout.button.url)}" style="display:inline-block;background:#c2416b;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px">${e(layout.button.label)}</a>` : ""}
</td></tr>
<tr><td style="padding:16px 24px;color:#8a7b76;font-size:12px;border-top:1px solid #f0e6e1">${e(layout.footer)}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    layout.title,
    "",
    layout.intro,
    "",
    ...layout.rows.map(([label, value]) => `${label}：${value}`),
    ...(layout.note ? ["", layout.note] : []),
    ...(layout.button ? ["", `${layout.button.label}：${layout.button.url}`] : []),
    "",
    layout.footer,
  ].join("\n");

  return { html, text };
}
