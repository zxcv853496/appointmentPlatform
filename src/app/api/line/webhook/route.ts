import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { lineConfigured, parseLinkCode, replyMessage, verifySignature } from "@/lib/line";
import { createAdminClient } from "@/lib/supabase/admin";

// Webhook URL to set in the LINE Developers console: https://<your domain>/api/line/webhook

type LineEvent = {
  type: string;
  replyToken?: string;
  source?: { type: string; userId?: string };
  message?: { type: string; text?: string };
};

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!lineConfigured()) return NextResponse.json({ error: "line_not_configured" }, { status: 503 });

  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-line-signature"), process.env.LINE_CHANNEL_SECRET!)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  const { events = [] } = JSON.parse(raw) as { events?: LineEvent[] };
  const admin = createAdminClient();

  for (const event of events) {
    const userId = event.source?.type === "user" ? event.source.userId : undefined;
    if (!userId) continue; // Only 1:1 chats with providers matter.

    try {
      if (event.type === "unfollow") {
        await admin.rpc("unlink_line_user", { p_line_user_id: userId });
        continue;
      }

      if (!event.replyToken) continue;
      const t = await getTranslations({ locale: DEFAULT_LOCALE, namespace: "line" });

      if (event.type === "follow") {
        // Providers who signed in with LINE are linked as soon as they add the friend.
        const { data } = await admin.rpc("link_line_by_follow", { p_line_user_id: userId });
        const linked = data as { display_name: string; locale: string } | null;
        if (linked) {
          const tp = await getTranslations({
            locale: isLocale(linked.locale) ? linked.locale : DEFAULT_LOCALE,
            namespace: "line",
          });
          await replyMessage(event.replyToken, [{ type: "text", text: tp("linked", { name: linked.display_name }) }]);
        } else {
          await replyMessage(event.replyToken, [{ type: "text", text: t("welcome") }]);
        }
        continue;
      }

      if (event.type === "message" && event.message?.type === "text") {
        const code = parseLinkCode(event.message.text ?? "");
        if (!code) {
          await replyMessage(event.replyToken, [{ type: "text", text: t("help") }]);
          continue;
        }

        const { data } = await admin.rpc("link_line_by_code", { p_code: code, p_line_user_id: userId });
        const provider = data as { display_name: string; locale: string } | null;
        if (!provider) {
          await replyMessage(event.replyToken, [{ type: "text", text: t("codeInvalid") }]);
          continue;
        }

        const tp = await getTranslations({
          locale: isLocale(provider.locale) ? provider.locale : DEFAULT_LOCALE,
          namespace: "line",
        });
        await replyMessage(event.replyToken, [
          { type: "text", text: tp("linked", { name: provider.display_name }) },
        ]);
      }
    } catch (error) {
      // One failing event must not make LINE retry the whole batch.
      console.error("[line webhook]", event.type, error instanceof Error ? error.message : error);
    }
  }

  return NextResponse.json({ ok: true });
}
