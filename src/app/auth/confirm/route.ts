import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { autoLinkLine } from "@/lib/line-autolink";
import { oauthErrorCode } from "@/lib/oauth";
import { createClient } from "@/lib/supabase/server";

/** Only same-site paths, so the link can't be turned into an open redirect. */
function safeNext(value: string | null, fallback: string): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

// Target of the sign-up confirmation and password reset emails, of Google sign-in, and
// of linking Google on the account page (LINE returns to /auth/line/callback instead).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // Linking Google from the account page comes back here with next=/dashboard/account.
  const linking = searchParams.get("next") === "/dashboard/account";
  // The provider or Supabase refused the sign-in (user cancelled, no email shared, ...).
  const oauthError = searchParams.get("error");
  if (oauthError) {
    const description = searchParams.get("error_description");
    console.error("[oauth] callback error:", oauthError, searchParams.get("error_code"), description);
    if (linking) {
      const code = searchParams.get("error_code") === "identity_already_exists" ? "google_taken" : "oauth_failed";
      return NextResponse.redirect(new URL(`/dashboard/account?error=${code}`, request.url));
    }
    const code = oauthErrorCode(oauthError, description);
    return NextResponse.redirect(new URL(`/login?error=${code}`, request.url));
  }

  const supabase = await createClient();

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"), type === "recovery" ? "/reset-password" : "/onboarding");

  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    // Google sign-in: link LINE notifications if possible (no-op without a LINE user id).
    if (ok) await autoLinkLine(supabase);
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (linking) {
    const target = ok ? "/dashboard/account?notice=google_login_linked" : "/dashboard/account?error=oauth_failed";
    return NextResponse.redirect(new URL(target, request.url));
  }
  return NextResponse.redirect(new URL(ok ? next : "/login?error=link_expired", request.url));
}
