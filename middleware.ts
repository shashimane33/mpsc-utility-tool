// middleware.ts (at project root)
import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  matcher: [
    "/prep/attempts/:path*",
    "/prep/my-preparation",
    "/prep/custom-practice",
    "/prep/bookmarks",
    "/prep/mistakes",
    "/prep/profile",
    "/auth/:path*",
    "/api/prep/me",
    "/api/prep/profile",
    "/api/prep/attempts/:path*",
    "/api/prep/bookmarks/:path*",
    "/api/prep/custom-practice/:path*",
    "/api/prep/mistakes/:path*",
    "/api/prep/my-preparation",
    "/api/auth/:path*",
  ],
};