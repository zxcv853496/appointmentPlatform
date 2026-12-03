import { randomBytes } from "node:crypto";
import type { AdminUserAttributes } from "@supabase/supabase-js";
import type { LineProfile } from "@/lib/line-login";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Finds or creates the Supabase user for a verified LINE profile (matched by email,
 * like Supabase links Google sign-ins) and returns a one-time magic-link token hash
 * that the caller turns into a session with verifyOtp. No email is sent.
 *
 * The LINE user id goes in app_metadata.line_user_id (only the service role can
 * write it). New users get password_set: false, since Supabase gives them an
 * "email" identity even though they have no password.
 */
export async function lineSignInTokenHash(profile: LineProfile & { email: string }): Promise<string> {
  const admin = createAdminClient().auth.admin;
  const { sub, email, name, picture } = profile;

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
