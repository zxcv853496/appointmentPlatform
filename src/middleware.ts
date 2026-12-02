import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only routes that need the provider session; public booking pages skip it.
  matcher: ["/dashboard/:path*", "/onboarding", "/login", "/signup", "/reset-password", "/auth/:path*"],
};
