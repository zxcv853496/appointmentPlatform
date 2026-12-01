import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Auto-cancels unpaid bookings past their payment deadline (SPEC 4).
// Call with "Authorization: Bearer $CRON_SECRET".
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data, error } = await createAdminClient().rpc("expire_unpaid_bookings");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // TODO(email): notify customer and provider for each cancelled booking (SPEC 3.3).
  return NextResponse.json({ cancelled: (data as string[] | null)?.length ?? 0 });
}
