import type { NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { buildIcs } from "@/lib/ics";
import { createClient } from "@/lib/supabase/server";

type Detail = {
  service_name: string;
  starts_at: string;
  ends_at: string;
  status: string;
  provider: { display_name: string };
};

// GET /b/{token}/calendar.ics: "add to calendar" file for an active booking.
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_booking_by_token", { p_token: token });
  const b = data as Detail | null;
  if (!b || !["pending_payment", "payment_reported", "confirmed"].includes(b.status)) {
    return new Response("Not found", { status: 404 });
  }

  const t = await getTranslations("customer");
  const pageUrl = new URL(`/b/${token}`, request.url).toString();
  const ics = buildIcs({
    uid: `${token}@booking`,
    start: new Date(b.starts_at),
    end: new Date(b.ends_at),
    summary: `${b.service_name}｜${b.provider.display_name}`,
    description: t("icsDescription", { url: pageUrl }),
    url: pageUrl,
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="booking.ics"',
      // Personal data: never cache in shared caches.
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
