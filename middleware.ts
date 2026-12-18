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
    "/api/auth/:path*",
  ],
};