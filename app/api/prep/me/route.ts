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
    let displayName: string | null = user.fullName ?? null;
    let avatarKey: string | null = null;
    let onboardingCompleted = true;
    let targetExams: string[] = [];
    let attemptYear: number | null = null;

    try {
      const profile = await getUserProfile(db, user.id, {
        email: user.email,
        fullName: user.fullName ?? null,
      });
      profileCompletionPercent = profile.completionPercent;
      displayName = profile.fullName ?? user.fullName ?? null;
      avatarKey = profile.avatarKey;
      onboardingCompleted = profile.onboardingCompleted;
      targetExams = profile.targetExams;
      attemptYear = profile.attemptYear;
    } catch {
      // Graceful fallback if profile migration is not yet applied
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          provider: user.provider ?? "email",
          avatarUrl: user.avatarUrl ?? null,
        },
        profileCompletionPercent,
        displayName,
        avatarKey,
        onboardingCompleted,
        targetExams,
        attemptYear,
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
