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
import { enabledOAuthProviders, hasPassword, isOAuthKey } from "@/lib/oauth";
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
  redirect("/dashboard");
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

/** Sends the user to LINE's consent page; LINE returns to /auth/line/callback. */
async function startLineLogin(): Promise<never> {
  if (!lineLoginConfigured()) {
    console.error("[line login] LINE_LOGIN_CHANNEL_ID / LINE_LOGIN_CHANNEL_SECRET not set");
    redirect("/login?error=oauth_failed");
  }
  const loginState = newLoginState();
  (await cookies()).set(LINE_LOGIN_COOKIE, encodeLoginState(loginState), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/line",
    maxAge: LINE_LOGIN_COOKIE_MAX_AGE,
  });
  redirect(lineAuthorizeUrl(process.env.LINE_LOGIN_CHANNEL_ID!, lineLoginRedirectUri(), loginState));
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
