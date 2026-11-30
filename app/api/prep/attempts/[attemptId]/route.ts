import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { requireAttemptFeatureContext } from "@/features/prep/server/attemptAccess";
import { getAttemptWithQuestions } from "@/features/prep/repositories/attemptRepository";
import { getUserBookmarkedQuestionIds } from "@/features/prep/repositories/studyToolsRepository";
import { serializeAttemptResponse } from "@/features/prep/server/attemptSerializer";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await context.params;
    const { user, db } = await requireAttemptFeatureContext(attemptId);

    const data = await getAttemptWithQuestions(db, user.id, attemptId);
    if (!data) {
      throw new PrepHttpError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
    }

    const bookmarkedIds = await getUserBookmarkedQuestionIds(
      db,
      user.id,
      data.questions.map((q) => q.source_question_id)
    );

    return NextResponse.json(
      serializeAttemptResponse(data.attempt, data.questions, Date.now(), bookmarkedIds),
      {
        status: 200,
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}