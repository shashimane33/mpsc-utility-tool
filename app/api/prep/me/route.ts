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
    const [flags, profile] = await Promise.all([
      listPrepFeatureFlags(db),
      getUserProfile(db, user.id, {
        email: user.email,
        fullName: user.fullName ?? null,
      }).catch(() => null),
    ]);

    const enabledFeatures = Object.fromEntries(
      flags.map((flag) => [flag.feature_key, flag.is_enabled === 1])
    );

    const profileCompletionPercent = profile?.completionPercent ?? 0;
    const displayName: string | null =
      profile?.fullName ?? user.fullName ?? null;
    const avatarKey: string | null = profile?.avatarKey ?? null;
    const onboardingCompleted = profile?.onboardingCompleted ?? true;
    const targetExams: string[] = profile?.targetExams ?? [];
    const attemptYear: number | null = profile?.attemptYear ?? null;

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
