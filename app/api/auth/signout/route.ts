import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/supabase/redirect";

export async function POST(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/prep");

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(`${origin}${nextPath}`, { status: 303 });
}