/**
 * @file app/api/prep/custom-practice/meta/route.ts
 * @description
 * Returns Custom PYQ Practice filter matrix (exam groups, years, subjects,
 * per-cell eligible/unseen counts) and the user's active unfinished custom attempts.
 * Never exposes `correct_option`. Enforces `prep_custom_practice` + `no-store`.
 */

import { NextResponse } from "next/server";
import {
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { getCustomPracticeMetadata } from "@/features/prep/repositories/customPracticeRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_custom_practice"
    );
    const meta = await getCustomPracticeMetadata(db, user.id);
    return NextResponse.json(meta, { status: 200, headers: NO_STORE });
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
