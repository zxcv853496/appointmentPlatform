import { createHmac, timingSafeEqual } from "node:crypto";

// LINE Messaging API, used only to message providers through the platform's
// official account. Server-only: needs the channel secret and access token.

const API = "https://api.line.me/v2/bot/message";

export type LineMessage = { type: "text"; text: string };

export function lineConfigured(): boolean {
  return !!process.env.LINE_CHANNEL_SECRET && !!process.env.LINE_CHANNEL_ACCESS_TOKEN;
}

/** Checks the X-Line-Signature header: base64(HMAC-SHA256(channel secret, raw body)). */
export function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  let given: Buffer;
  try {
    given = Buffer.from(signature, "base64");
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function call(path: string, body: unknown): Promise<void> {
  const res = await fetch(`${API}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    // Don't log message contents (customer names); status and LINE's error are enough.
    throw new Error(`LINE ${path} failed: ${res.status} ${await res.text()}`);
  }
}

/** Reply to a webhook event. Replies don't count toward the monthly message quota. */
export function replyMessage(replyToken: string, messages: LineMessage[]) {
  return call("reply", { replyToken, messages });
}

/** Push to a user. Counts toward the official account's monthly quota. */
export function pushMessage(to: string, messages: LineMessage[]) {
  return call("push", { to, messages });
}

/** True when the user has the official account as a friend (the profile API answers 404 otherwise). */
export async function isFriend(userId: string): Promise<boolean> {
  const res = await fetch(`https://api.line.me/v2/bot/profile/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}` },
  });
  if (res.ok) return true;
  if (res.status !== 404) throw new Error(`LINE profile failed: ${res.status}`);
  return false;
}

/** "add friend" link for the official account, e.g. https://line.me/R/ti/p/@123abcde */
export function addFriendUrl(): string | null {
  const id = process.env.NEXT_PUBLIC_LINE_BOT_BASIC_ID;
  return id ? `https://line.me/R/ti/p/${encodeURIComponent(id)}` : null;
}

/** A link code as typed in LINE: 8 letters/digits, optional dash or spaces. */
export function parseLinkCode(text: string): string | null {
  const compact = text.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-HJ-NP-Z2-9]{8}$/.test(compact) ? compact : null;
}
