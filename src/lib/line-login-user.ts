import { randomBytes } from "node:crypto";
import type { AdminUserAttributes } from "@supabase/supabase-js";
import type { LineProfile } from "@/lib/line-login";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Finds or creates the Supabase user for a verified LINE profile and returns a
 * one-time magic-link token hash that the caller turns into a session with
 * verifyOtp. No email is sent.
 *
 * The user is found by LINE user id first (whoever signed in with this LINE
 * account, or linked it on the account page), since a provider who signed up with
 * Google usually has a different email on LINE. Otherwise by email, like Supabase
 * links Google sign-ins, or a new user is created.
 *
 * The LINE user id goes in app_metadata.line_user_id (only the service role can
 * write it). New users get password_set: false, since Supabase gives them an
 * "email" identity even though they have no password.
 */
export async function lineSignInTokenHash(profile: LineProfile & { email: string }): Promise<string> {
  const client = createAdminClient();
  const admin = client.auth.admin;
  const { sub, email, name, picture } = profile;

  const found = await client.rpc("find_user_for_line_login", { p_line_user_id: sub });
  if (found.error) throw found.error;
  const match = (found.data as { id: string; email: string }[] | null)?.[0];
  if (match) {
    const link = await admin.generateLink({ type: "magiclink", email: match.email });
    if (link.error) throw link.error;
    return link.data.properties.hashed_token;
  }

  const created = await admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { name, picture },
    app_metadata: { line_user_id: sub, password_set: false },
  });
  const existing = !!created.error && ["email_exists", "user_already_exists"].includes(created.error.code ?? "");
  if (created.error && !existing) throw created.error;

  const link = await admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;

  if (existing) {
    const user = link.data.user;
    const appMetadata: Record<string, unknown> = {};
    const updates: AdminUserAttributes = {};
    if (user.app_metadata?.line_user_id !== sub) appMetadata.line_user_id = sub;
    if (!user.email_confirmed_at) {
      // Signed up with this email but never confirmed it: whoever did may not own the
      // address, so their password must not open the account LINE just proved is ours.
      updates.password = randomBytes(32).toString("base64url");
      appMetadata.password_set = false;
    }
    if (Object.keys(appMetadata).length > 0) updates.app_metadata = appMetadata;
    if (Object.keys(updates).length > 0) {
      const { error } = await admin.updateUserById(user.id, updates);
      if (error) throw error;
    }
  }

  return link.data.properties.hashed_token;
}

/**
 * Account page: links LINE sign-in to a signed-in user (moving it off any other
 * account that had it), or unlinks it with null. LINE notifications are separate.
 */
export async function setLineLogin(userId: string, lineUserId: string | null): Promise<void> {
  const { error } = await createAdminClient().rpc("set_line_login", {
    p_user_id: userId,
    p_line_user_id: lineUserId,
  });
  if (error) throw error;
}
