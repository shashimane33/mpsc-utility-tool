import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import {
  createOfficialAttempt,
  type AttemptLanguage,
  type AttemptMode,
} from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function POST(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_previous_papers"
    );

    const body = (await request.json().catch(() => null)) as {
      examId?: unknown;
      mode?: unknown;
      discardExisting?: unknown;
      language?: unknown;
    } | null;

    if (!body || typeof body.examId !== "string" || !body.examId.trim()) {
      throw new PrepHttpError(400, "BAD_REQUEST", "examId is required.");
    }

    const mode: AttemptMode = body.mode === "practice" ? "practice" : "exam";
    const language: AttemptLanguage = body.language === "en" ? "en" : "mr";
    const discardExisting = body.discardExisting === true;

    try {
      const result = await createOfficialAttempt(
        db,
        user.id,
        body.examId.trim(),
        mode,
        { discardExisting, language }
      );

      return NextResponse.json(result, {
        status: result.resumed ? 200 : 201,
        headers: NO_STORE,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "PUBLISHED_EXAM_NOT_FOUND") {
        throw new PrepHttpError(404, "EXAM_NOT_FOUND", "Published exam not found.");
      }
      if (err instanceof Error && err.message === "EXAM_HAS_NO_QUESTIONS") {
        throw new PrepHttpError(422, "EXAM_EMPTY", "Exam has no questions to attempt.");
      }
      throw err;
    }
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}