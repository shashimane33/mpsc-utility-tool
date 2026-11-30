/**
 * @file app/api/prep/my-preparation/route.ts
 * @description
 * Server-guarded My Preparation dashboard summary endpoint (`GET`).
 * Enforces Supabase auth, `prep_my_preparation` D1 feature flag, and `no-store` caching.
 */

import { NextResponse } from "next/server";
import {
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { getMyPreparationSummary } from "@/features/prep/repositories/myPreparationRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_my_preparation"
    );
    const summary = await getMyPreparationSummary(db, user.id);
    return NextResponse.json(summary, { status: 200, headers: NO_STORE });
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
