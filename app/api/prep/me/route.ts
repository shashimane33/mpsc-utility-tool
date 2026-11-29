import { NextResponse } from "next/server";
import {
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { listPrepFeatureFlags } from "@/features/prep/repositories/featureFlagRepository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user, db } = await requireAuthenticatedPrepContext();
    const flags = await listPrepFeatureFlags(db);

    const enabledFeatures = Object.fromEntries(
      flags.map((flag) => [flag.feature_key, flag.is_enabled === 1])
    );

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
        },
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
