import type { Provider } from "@supabase/supabase-js";

// Social sign-in providers. Google is built into Supabase Auth; LINE is a
// custom OIDC provider created in the Supabase dashboard as `custom:line`.
export const OAUTH_PROVIDERS = {
  google: "google",
  line: "custom:line",
} as const satisfies Record<string, Provider>;

export type OAuthKey = keyof typeof OAUTH_PROVIDERS;

export function isOAuthKey(value: string): value is OAuthKey {
  return Object.hasOwn(OAUTH_PROVIDERS, value);
}

/**
 * Turned off in code regardless of OAUTH_PROVIDERS.
 *
 * LINE: temporarily off. LINE web login signs its ID token with HS256 (channel secret),
 * but Supabase's custom OIDC provider only verifies with the JWKS keys from discovery,
 * so sign-in fails with "Error getting user profile from external provider".
 * To bring it back, handle LINE Login in the app (exchange the code ourselves, check
 * the ID token with LINE's /oauth2/v2.1/verify, then sign the user in through
 * Supabase), and remove "line" here.
 */
const DISABLED_PROVIDERS: readonly OAuthKey[] = ["line"];

/**
 * Providers turned on in OAUTH_PROVIDERS (comma-separated, e.g. "google,line").
 * Empty or unset hides the buttons, so a provider not yet set up in Supabase never shows.
 */
export function enabledOAuthProviders(value = process.env.OAUTH_PROVIDERS): OAuthKey[] {
  const keys = (value ?? "").split(",").map((s) => s.trim().toLowerCase());
  return (Object.keys(OAUTH_PROVIDERS) as OAuthKey[]).filter(
    (k) => keys.includes(k) && !DISABLED_PROVIDERS.includes(k),
  );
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

type Identity = { provider: string; id?: string; identity_data?: Record<string, unknown> };

/** The LINE user id from a LINE sign-in identity, if the user has one. */
export function lineUserIdOf(identities: Identity[] | undefined): string | null {
  const line = identities?.find((i) => i.provider === OAUTH_PROVIDERS.line);
  const sub = line?.identity_data?.sub ?? line?.id;
  return typeof sub === "string" && sub ? sub : null;
}

/** Name from the Google / LINE profile, to pre-fill the display name. */
export function profileName(metadata: Record<string, unknown> | undefined): string {
  for (const key of ["full_name", "name", "display_name"]) {
    const value = metadata?.[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 50);
  }
  return "";
}

type AccountUser = {
  identities?: Identity[];
  app_metadata?: Record<string, unknown>;
};

/**
 * Whether the user can log in with email + password. Email sign-ups have an "email"
 * identity; Google / LINE users who set a password later are marked in app_metadata
 * (Supabase doesn't add an identity for that).
 */
export function hasPassword(user: AccountUser | null | undefined): boolean {
  if (!user) return false;
  return !!user.identities?.some((i) => i.provider === "email") || user.app_metadata?.password_set === true;
}

export type LoginMethod = "password" | OAuthKey;

/** Ways this user can log in, in display order. */
export function loginMethods(user: AccountUser | null | undefined): LoginMethod[] {
  const methods: LoginMethod[] = hasPassword(user) ? ["password"] : [];
  for (const key of Object.keys(OAUTH_PROVIDERS) as OAuthKey[]) {
    if (user?.identities?.some((i) => i.provider === OAUTH_PROVIDERS[key])) methods.push(key);
  }
  return methods;
}
