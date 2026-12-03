import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { autoLinkLine } from "@/lib/line-autolink";
import {
  decodeLoginState,
  exchangeLineCode,
  LINE_LOGIN_COOKIE,
  lineCallbackError,
  lineLoginConfigured,
  lineLoginRedirectUri,
  verifyLineIdToken,
} from "@/lib/line-login";
import { lineSignInTokenHash, setLineLogin } from "@/lib/line-login-user";
import type { OAuthErrorCode } from "@/lib/oauth";
import { adminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// LINE returns here after the consent page: from the login page (startLineLogin in
// app/auth/actions.ts), or from the account page to link LINE sign-in (linkLineLogin).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const cookieStore = await cookies();
  const saved = decodeLoginState(cookieStore.get(LINE_LOGIN_COOKIE)?.value);
  cookieStore.delete({ name: LINE_LOGIN_COOKIE, path: "/auth/line" });

  const back = saved?.link ? "/dashboard/account" : "/login";
  const fail = (code: OAuthErrorCode) => NextResponse.redirect(new URL(`${back}?error=${code}`, request.url));

  // The state must match the one we set, so another site can't feed us its own code.
  if (!saved || searchParams.get("state") !== saved.state) {
    console.error("[line login] missing or mismatched state");
    return fail("oauth_failed");
  }

  const lineError = searchParams.get("error");
  if (lineError) {
    console.error("[line login] callback error:", lineError, searchParams.get("error_description"));
    return fail(lineCallbackError(lineError));
  }

  const code = searchParams.get("code");
  if (!code || !lineLoginConfigured() || !adminConfigured()) {
    console.error("[line login] no code, or LINE Login / service role not configured");
    return fail("oauth_failed");
  }

  const supabase = await createClient();

  if (saved.link) {
    // Linking needs the account the user is signed in to; LINE only proves the LINE side.
    const { data } = await supabase.auth.getUser();
    if (!data.user) return NextResponse.redirect(new URL("/login", request.url));
    try {
      const profile = await verifyLineIdToken(await exchangeLineCode(code, lineLoginRedirectUri()), saved.nonce);
      await setLineLogin(data.user.id, profile.sub);
    } catch (error) {
      console.error("[line login] link:", error instanceof Error ? error.message : error);
      return fail("oauth_failed");
    }
    await autoLinkLine(supabase);
    return NextResponse.redirect(new URL("/dashboard/account?notice=line_login_linked", request.url));
  }

  let tokenHash: string;
  try {
    const profile = await verifyLineIdToken(await exchangeLineCode(code, lineLoginRedirectUri()), saved.nonce);
    // Notifications go to this email, so a LINE account without one (or a channel
    // without the email permission) can't sign up this way.
    if (!profile.email) return fail("oauth_no_email");
    tokenHash = await lineSignInTokenHash({ ...profile, email: profile.email });
  } catch (error) {
    console.error("[line login]", error instanceof Error ? error.message : error);
    return fail("oauth_failed");
  }

  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (error) {
    console.error("[line login] verifyOtp error:", error.status, error.code, error.message);
    return fail("oauth_failed");
  }
  await autoLinkLine(supabase);

  // Onboarding sends providers who already set up their page on to the dashboard.
  return NextResponse.redirect(new URL("/onboarding", request.url));
}
