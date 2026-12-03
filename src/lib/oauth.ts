// Social sign-in providers. Google is Supabase's built-in provider; LINE is handled
// by the app (src/lib/line-login.ts) and signs the user in through Supabase, so its
// LINE user id lives in app_metadata.line_user_id instead of an identity.
export const OAUTH_PROVIDERS = ["google", "line"] as const;

export type OAuthKey = (typeof OAUTH_PROVIDERS)[number];

export function isOAuthKey(value: string): value is OAuthKey {
  return (OAUTH_PROVIDERS as readonly string[]).includes(value);
}

/**
 * Providers turned on in OAUTH_PROVIDERS (comma-separated, e.g. "google,line").
 * Empty or unset hides the buttons, so a provider not yet set up never shows.
 */
export function enabledOAuthProviders(value = process.env.OAUTH_PROVIDERS): OAuthKey[] {
  const keys = (value ?? "").split(",").map((s) => s.trim().toLowerCase());
  return OAUTH_PROVIDERS.filter((k) => keys.includes(k));
}

export type OAuthErrorCode = "oauth_cancelled" | "oauth_no_email" | "oauth_failed";

/**
 * Maps the ?error= / ?error_description= Supabase adds to the redirect when a sign-in fails.
 * A missing email (LINE account without one, or permission not granted) gets its own message
 * pointing to email sign-up, since notifications need an email.
 */
export function oauthErrorCode(error: string | null, description: string | null): OAuthErrorCode {
  if (error === "access_denied") return "oauth_cancelled";
  if (description && /email/i.test(description)) return "oauth_no_email";
  return "oauth_failed";
}

type Identity = { provider: string };

type AccountUser = {
  identities?: Identity[];
  app_metadata?: Record<string, unknown>;
};

/** The LINE user id of a user who signed in with LINE, if any. */
export function lineUserIdOf(user: AccountUser | null | undefined): string | null {
  const id = user?.app_metadata?.line_user_id;
  return typeof id === "string" && id ? id : null;
}

/** Name from the Google / LINE profile, to pre-fill the display name. */
export function profileName(metadata: Record<string, unknown> | undefined): string {
  for (const key of ["full_name", "name", "display_name"]) {
    const value = metadata?.[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 50);
  }
  return "";
}

/**
 * Whether the user can log in with email + password. app_metadata.password_set, when
 * present, decides: LINE sign-ups get false (Supabase gives them an "email" identity
 * with no password), and Google / LINE users who set a password later get true.
 * Otherwise email sign-ups have an "email" identity.
 */
export function hasPassword(user: AccountUser | null | undefined): boolean {
  if (!user) return false;
  const flag = user.app_metadata?.password_set;
  if (typeof flag === "boolean") return flag;
  return !!user.identities?.some((i) => i.provider === "email");
}

export type LoginMethod = "password" | OAuthKey;

/** Ways this user can log in, in display order. */
export function loginMethods(user: AccountUser | null | undefined): LoginMethod[] {
  const methods: LoginMethod[] = hasPassword(user) ? ["password"] : [];
  if (user?.identities?.some((i) => i.provider === "google")) methods.push("google");
  if (lineUserIdOf(user)) methods.push("line");
  return methods;
}
