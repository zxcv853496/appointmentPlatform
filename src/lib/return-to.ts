// Where to go after signing in, when a signed-out visit to a dashboard page was sent
// to /login (e.g. the LINE menu link /dashboard/bookings?new=1). Kept in a short-lived
// cookie so it survives every sign-in route (email, Google, LINE) without threading it
// through each one: they all end on /dashboard, where the middleware picks it up.

export const RETURN_TO_COOKIE = "return_to";
export const RETURN_TO_MAX_AGE = 60 * 10;

/** Only dashboard paths on this site, so the cookie can't become an open redirect. */
export function safeReturnTo(value: string | undefined | null): string | null {
  if (!value) return null;
  return value.startsWith("/dashboard/") || value.startsWith("/dashboard?") ? value : null;
}
