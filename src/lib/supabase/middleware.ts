import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { RETURN_TO_COOKIE, RETURN_TO_MAX_AGE, safeReturnTo } from "@/lib/return-to";

/** Refreshes the auth session cookie and guards /dashboard. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;
  const loggedIn = !!data?.claims;
  const needsLogin = pathname.startsWith("/dashboard") || pathname === "/onboarding" || pathname === "/reset-password";
  const authPage = pathname === "/login" || pathname === "/signup";

  const redirectTo = (target: string) => {
    const url = request.nextUrl.clone();
    url.pathname = target;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Keep any refreshed session cookies.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!loggedIn && needsLogin) {
    const redirect = redirectTo("/login");
    // Come back to this page after signing in (see lib/return-to.ts).
    const returnTo = safeReturnTo(pathname + request.nextUrl.search);
    if (returnTo) {
      redirect.cookies.set(RETURN_TO_COOKIE, returnTo, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: RETURN_TO_MAX_AGE,
      });
    }
    return redirect;
  }
  // Already logged in: skip the login / sign-up forms.
  if (loggedIn && authPage) return redirectTo("/dashboard");

  // Every sign-in ends on /dashboard: send the user on to the page they first asked for.
  if (loggedIn && pathname === "/dashboard") {
    const returnTo = safeReturnTo(request.cookies.get(RETURN_TO_COOKIE)?.value);
    if (returnTo) {
      const redirect = NextResponse.redirect(new URL(returnTo, request.url));
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      redirect.cookies.delete(RETURN_TO_COOKIE);
      return redirect;
    }
  }

  return response;
}
