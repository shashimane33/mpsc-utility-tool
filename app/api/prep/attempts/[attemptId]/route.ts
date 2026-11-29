import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { getAttemptWithQuestions } from "@/features/prep/repositories/attemptRepository";
import { serializeAttemptResponse } from "@/features/prep/server/attemptSerializer";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_previous_papers"
    );
    const { attemptId } = await context.params;

    const data = await getAttemptWithQuestions(db, user.id, attemptId);
    if (!data) {
      throw new PrepHttpError(404, "ATTEMPT_NOT_FOUND", "Attempt not found.");
    }

    return NextResponse.json(
      serializeAttemptResponse(data.attempt, data.questions),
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