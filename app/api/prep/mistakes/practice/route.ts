/**
 * @file app/api/prep/mistakes/practice/route.ts
 * @description
 * Launches a Practice Mode retry attempt from the authenticated user's
 * Mistake Notebook (`needs_practice` by default). Answering correctly inside
 * the resulting Practice Mode session transitions items to `improved` while
 * preserving `wrong_count`.
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import {
  createStudyToolPracticeAttempt,
  type MistakeMissReasonFilter,
} from "@/features/prep/repositories/studyToolsRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function POST(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_mistake_notebook"
    );

    const body = (await request.json().catch(() => null)) as {
      subject?: unknown;
      missReason?: unknown;
      includeImproved?: unknown;
      limit?: unknown;
      language?: unknown;
    } | null;

    const subject =
      body && typeof body.subject === "string" ? body.subject.trim() : undefined;
    const missReason: MistakeMissReasonFilter =
      body?.missReason === "wrong" || body?.missReason === "unattempted"
        ? body.missReason
        : "all";
    const includeImproved = body?.includeImproved === true;
    const limit =
      body && typeof body.limit === "number" && Number.isInteger(body.limit)
        ? body.limit
        : 50;
    const language: AttemptLanguage = body?.language === "en" ? "en" : "mr";

    try {
      const result = await createStudyToolPracticeAttempt(
        db,
        user.id,
        "mistakes",
        { subject, missReason, includeImproved, limit, language }
      );
      return NextResponse.json(result, { status: 201, headers: NO_STORE });
    } catch (err) {
      if (err instanceof Error && err.message === "NO_STUDY_QUESTIONS_FOUND") {
        throw new PrepHttpError(
          422,
          "NO_MISTAKES_TO_PRACTICE",
          "No Mistake Notebook questions match this filter."
        );
      }
      throw err;
    }
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
