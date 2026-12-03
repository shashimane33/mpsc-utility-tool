import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/supabase/redirect";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { extractGoogleProfileMetadata } from "@/features/prep/domain/profile";
import { seedUserProfileFromAuth } from "@/features/prep/repositories/profileRepository";

async function seedAuthenticatedUserProfile(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>
) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const db = await getPrepDb();
    if (!db) return;

    const meta = extractGoogleProfileMetadata(user);
    await seedUserProfileFromAuth(db, user.id, {
      email: meta.email ?? user.email ?? null,
      fullName: meta.fullName,
    });
  } catch (err) {
    console.warn("Profile auth seed skipped during callback:", err);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/prep");

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/auth/login?error=auth_unconfigured`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await seedAuthenticatedUserProfile(supabase);
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      await seedAuthenticatedUserProfile(supabase);
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/auth/login?error=auth_callback_failed&next=${encodeURIComponent(nextPath)}`
  );
}
