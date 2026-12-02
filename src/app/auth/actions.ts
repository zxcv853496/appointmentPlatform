"use server";

import { redirect } from "next/navigation";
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
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[reset] update error:", error.status, error.code, error.message);
    redirect("/reset-password?error=reset_failed");
  }
  redirect("/dashboard/settings?notice=password_updated");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
