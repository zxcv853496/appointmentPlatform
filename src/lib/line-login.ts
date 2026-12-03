import { randomBytes } from "node:crypto";
import type { OAuthErrorCode } from "@/lib/oauth";

// LINE Login (web), handled by the app instead of a Supabase custom provider:
// LINE signs web-login ID tokens with HS256 (channel secret), which Supabase's
// OIDC provider can't verify. We exchange the code ourselves and check the ID
// token with LINE's verify endpoint, which works whatever the signing algorithm.
// Server-only: needs the LINE Login channel secret.

const AUTHORIZE_URL = "https://access.line.me/oauth2/v2.1/authorize";
const TOKEN_URL = "https://api.line.me/oauth2/v2.1/token";
const VERIFY_URL = "https://api.line.me/oauth2/v2.1/verify";

/** Cookie holding state + nonce between the redirect to LINE and the callback. */
export const LINE_LOGIN_COOKIE = "line_login";
export const LINE_LOGIN_COOKIE_MAX_AGE = 10 * 60;

export function lineLoginConfigured(): boolean {
  return !!process.env.LINE_LOGIN_CHANNEL_ID && !!process.env.LINE_LOGIN_CHANNEL_SECRET;
}

export function lineLoginRedirectUri(): string {
  return `${process.env.NEXT_PUBLIC_SITE_URL}/auth/line/callback`;
}

/** link: started from the account page to link LINE sign-in to the signed-in user. */
export type LoginState = { state: string; nonce: string; link?: true };

export function newLoginState(link = false): LoginState {
  const state = randomBytes(16).toString("base64url");
  const nonce = randomBytes(16).toString("base64url");
  return link ? { state, nonce, link: true } : { state, nonce };
}

export function encodeLoginState({ state, nonce, link }: LoginState): string {
  return link ? `${state}.${nonce}.link` : `${state}.${nonce}`;
}

export function decodeLoginState(value: string | undefined): LoginState | null {
  const [state, nonce, mode, ...rest] = (value ?? "").split(".");
  if (!state || !nonce || rest.length > 0) return null;
  if (mode === undefined) return { state, nonce };
  return mode === "link" ? { state, nonce, link: true } : null;
}

/** LINE's consent page. bot_prompt=normal adds an "add the official account" checkbox. */
export function lineAuthorizeUrl(channelId: string, redirectUri: string, { state, nonce }: LoginState): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: channelId,
    redirect_uri: redirectUri,
    state,
    nonce,
    scope: "openid profile email",
    bot_prompt: "normal",
  });
  return `${AUTHORIZE_URL}?${params}`;
}

/** Maps LINE's ?error= on the callback. */
export function lineCallbackError(error: string): OAuthErrorCode {
  return error === "access_denied" ? "oauth_cancelled" : "oauth_failed";
}

export type LineProfile = { sub: string; email: string | null; name: string; picture: string | null };

/** Reads the claims LINE's verify endpoint returns. Null when there is no user id. */
export function parseLineClaims(claims: unknown): LineProfile | null {
  if (!claims || typeof claims !== "object") return null;
  const c = claims as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const sub = text(c.sub);
  if (!sub) return null;
  return { sub, email: text(c.email), name: text(c.name) ?? "", picture: text(c.picture) };
}

async function postForm(url: string, body: Record<string, string>): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`LINE ${new URL(url).pathname} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

/** Exchanges the callback code for the user's ID token. */
export async function exchangeLineCode(code: string, redirectUri: string): Promise<string> {
  const data = (await postForm(TOKEN_URL, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: process.env.LINE_LOGIN_CHANNEL_ID!,
    client_secret: process.env.LINE_LOGIN_CHANNEL_SECRET!,
  })) as { id_token?: unknown };
  if (typeof data.id_token !== "string") throw new Error("LINE token response has no id_token");
  return data.id_token;
}

/**
 * Has LINE check the ID token: signature, issuer, audience (our channel), expiry and
 * the nonce we sent. Throws if LINE rejects it.
 */
export async function verifyLineIdToken(idToken: string, nonce: string): Promise<LineProfile> {
  const claims = await postForm(VERIFY_URL, {
    id_token: idToken,
    client_id: process.env.LINE_LOGIN_CHANNEL_ID!,
    nonce,
  });
  const profile = parseLineClaims(claims);
  if (!profile) throw new Error("LINE verify response has no sub");
  return profile;
}
