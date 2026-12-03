/**
 * @file app/api/prep/bookmarks/practice/route.ts
 * @description
 * Launches a Practice Mode attempt from the authenticated user's bookmarked questions.
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { createStudyToolPracticeAttempt } from "@/features/prep/repositories/studyToolsRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function POST(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext("prep_bookmarks");
    const body = (await request.json().catch(() => null)) as {
      subject?: unknown;
      limit?: unknown;
      language?: unknown;
    } | null;

    const subject =
      body && typeof body.subject === "string" ? body.subject.trim() : undefined;
    const limit =
      body && typeof body.limit === "number" && Number.isInteger(body.limit)
        ? body.limit
        : 50;
    const language: AttemptLanguage = body?.language === "en" ? "en" : "mr";

    try {
      const result = await createStudyToolPracticeAttempt(
        db,
        user.id,
        "bookmarks",
        { subject, limit, language }
      );
      return NextResponse.json(result, { status: 201, headers: NO_STORE });
    } catch (err) {
      if (err instanceof Error && err.message === "NO_STUDY_QUESTIONS_FOUND") {
        throw new PrepHttpError(
          422,
          "NO_BOOKMARKS_TO_PRACTICE",
          "No active bookmarked questions match this filter."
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
