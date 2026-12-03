"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  encodeLoginState,
  LINE_LOGIN_COOKIE,
  LINE_LOGIN_COOKIE_MAX_AGE,
  lineAuthorizeUrl,
  lineLoginConfigured,
  lineLoginRedirectUri,
  newLoginState,
} from "@/lib/line-login";
import { setLineLogin } from "@/lib/line-login-user";
import { RETURN_TO_COOKIE, safeReturnTo } from "@/lib/return-to";
import { enabledOAuthProviders, hasPassword, isOAuthKey, lineUserIdOf, loginMethods } from "@/lib/oauth";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function credentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

export async function login(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials(formData));
  if (error) {
    console.error("[login] Supabase error:", error.status, error.code, error.message);
    redirect("/login?error=login_failed");
  }
  // A server action's redirect may skip the middleware, so pick up the return page here too.
  const cookieStore = await cookies();
  const returnTo = safeReturnTo(cookieStore.get(RETURN_TO_COOKIE)?.value);
  if (returnTo) cookieStore.delete(RETURN_TO_COOKIE);
  redirect(returnTo ?? "/dashboard");
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...credentials(formData),
    options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm` },
  });
  if (error) {
    console.error("[signup] Supabase error:", error.status, error.code, error.message);
    redirect("/signup?error=signup_failed");
  }
  // With email confirmation on, there is no session until the link is clicked.
  if (!data.session) redirect("/login?notice=check_email");
  redirect("/onboarding");
}

/** Starts Google / LINE sign-in. New and existing users end up on /onboarding (via /auth/confirm or /auth/line/callback). */
export async function signInWithProvider(formData: FormData) {
  const key = String(formData.get("provider") ?? "");
  if (!isOAuthKey(key) || !enabledOAuthProviders().includes(key)) redirect("/login?error=oauth_failed");

  if (key === "line") return startLineLogin();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: key,
    options: { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm` },
  });
  if (error || !data.url) {
    console.error("[oauth] Supabase error:", key, error?.status, error?.code, error?.message);
    redirect("/login?error=oauth_failed");
  }
  redirect(data.url);
}

/**
 * Sends the user to LINE's consent page; LINE returns to /auth/line/callback.
 * link: from the account page, to link LINE sign-in to the signed-in user.
 */
async function startLineLogin(link = false): Promise<never> {
  if (!lineLoginConfigured()) {
    console.error("[line login] LINE_LOGIN_CHANNEL_ID / LINE_LOGIN_CHANNEL_SECRET not set");
    redirect(link ? "/dashboard/account?error=oauth_failed" : "/login?error=oauth_failed");
  }
  const loginState = newLoginState(link);
  (await cookies()).set(LINE_LOGIN_COOKIE, encodeLoginState(loginState), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/line",
    maxAge: LINE_LOGIN_COOKIE_MAX_AGE,
  });
  redirect(lineAuthorizeUrl(process.env.LINE_LOGIN_CHANNEL_ID!, lineLoginRedirectUri(), loginState));
}

/**
 * Account page: link LINE sign-in to this account. Only here, while signed in:
 * linking LINE notifications (a code anyone could be handed) does not grant sign-in.
 */
export async function linkLineLogin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  if (!enabledOAuthProviders().includes("line") || !adminConfigured()) {
    redirect("/dashboard/account?error=oauth_failed");
  }
  return startLineLogin(true);
}

/** Account page: stop LINE sign-in for this account, unless it is the only way in. */
export async function unlinkLineLogin() {
  const page = "/dashboard/account";
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/login");
  if (!lineUserIdOf(user)) redirect(page);
  if (!loginMethods(user).some((m) => m !== "line")) redirect(`${page}?error=only_login_method`);
  if (!adminConfigured()) redirect(`${page}?error=unknown`);

  try {
    await setLineLogin(user.id, null);
  } catch (error) {
    console.error("[line login] unlink error:", error instanceof Error ? error.message : error);
    redirect(`${page}?error=unknown`);
  }
  redirect(`${page}?notice=line_login_unlinked`);
}

/**
 * Account page: link Google sign-in to this account (Supabase manual linking, which
 * must be turned on in the Auth settings). Google returns to /auth/confirm.
 */
export async function linkGoogleLogin() {
  const page = "/dashboard/account";
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");
  if (!enabledOAuthProviders().includes("google")) redirect(`${page}?error=oauth_failed`);

  const { data, error } = await supabase.auth.linkIdentity({
    provider: "google",
    options: { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=${page}` },
  });
  if (error || !data.url) {
    console.error("[google link] Supabase error:", error?.status, error?.code, error?.message);
    redirect(`${page}?error=oauth_failed`);
  }
  redirect(data.url);
}

/** Account page: stop Google sign-in for this account, unless it is the only way in. */
export async function unlinkGoogleLogin() {
  const page = "/dashboard/account";
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/login");
  const google = user.identities?.find((i) => i.provider === "google");
  if (!google) redirect(page);
  if (!loginMethods(user).some((m) => m !== "google")) redirect(`${page}?error=only_login_method`);

  const { error } = await supabase.auth.unlinkIdentity(google);
  if (error) {
    console.error("[google link] unlink error:", error.status, error.code, error.message);
    redirect(`${page}?error=unknown`);
  }
  redirect(`${page}?notice=google_login_unlinked`);
}

/** Sends Supabase's reset email. Always says "sent" so it can't be used to probe which emails exist. */
export async function requestPasswordReset(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/reset-password`,
  });
  if (error) console.error("[reset] Supabase error:", error.status, error.code, error.message);
  redirect("/forgot-password?notice=reset_sent");
}

/** Sets a new password for the session opened by the reset link. */
export async function updatePassword(formData: FormData) {
  const supabase = await createClient();
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password !== String(formData.get("password_confirm") ?? "")) {
    redirect("/reset-password?error=invalid_input");
  }
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[reset] update error:", error.status, error.code, error.message);
    redirect("/reset-password?error=reset_failed");
  }
  await markPasswordSet(data.user.id);
  redirect("/dashboard/account?notice=password_updated");
}

/**
 * Remembers that a Google / LINE user now has a password, so settings asks for the
 * current one next time. Supabase doesn't track this for them; app_metadata can only
 * be written with the service role.
 */
async function markPasswordSet(userId: string) {
  if (!adminConfigured()) return;
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    app_metadata: { password_set: true },
  });
  if (error) console.error("[password] mark error:", error.status, error.code, error.message);
}

/**
 * Settings: set a first password (Google / LINE users) or change it. Changing needs the
 * current password, checked by signing in with it, since updateUser alone doesn't ask.
 */
export async function savePassword(formData: FormData) {
  const page = "/dashboard/account";
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user?.email) redirect("/login");

  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password !== String(formData.get("password_confirm") ?? "")) {
    redirect(`${page}?error=invalid_input`);
  }

  if (hasPassword(user)) {
    const current = String(formData.get("current_password") ?? "");
    const check = await supabase.auth.signInWithPassword({ email: user.email, password: current });
    if (check.error) redirect(`${page}?error=current_password_wrong`);
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[password] update error:", error.status, error.code, error.message);
    redirect(`${page}?error=${error.code === "same_password" ? "same_password" : "password_failed"}`);
  }
  await markPasswordSet(user.id);
  redirect(`${page}?notice=password_updated`);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
