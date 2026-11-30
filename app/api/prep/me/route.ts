import { NextResponse } from "next/server";
import {
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { listPrepFeatureFlags } from "@/features/prep/repositories/featureFlagRepository";
import { getUserProfile } from "@/features/prep/repositories/profileRepository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user, db } = await requireAuthenticatedPrepContext();
    const flags = await listPrepFeatureFlags(db);

    const enabledFeatures = Object.fromEntries(
      flags.map((flag) => [flag.feature_key, flag.is_enabled === 1])
    );

    let profileCompletionPercent = 0;
    let displayName: string | null = null;
    let avatarKey: string | null = null;
    try {
      const profile = await getUserProfile(db, user.id);
      profileCompletionPercent = profile.completionPercent;
      displayName = profile.fullName;
      avatarKey = profile.avatarKey;
    } catch {
      // Graceful fallback if 0007 migration is not yet applied
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
        },
        profileCompletionPercent,
        displayName,
        avatarKey,
        features: enabledFeatures,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );
  } catch (error) {
    const response = toPrepErrorResponse(error);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }
}
