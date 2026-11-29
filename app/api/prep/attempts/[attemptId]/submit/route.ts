import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { submitAttempt } from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_previous_papers"
    );
    const { attemptId } = await context.params;
    const body = (await request.json().catch(() => null)) as {
      autoSubmitted?: unknown;
    } | null;

    const summary = await submitAttempt(db, user.id, attemptId, {
      autoSubmitted: body?.autoSubmitted === true,
    });

    if (!summary) {
      throw new PrepHttpError(
        404,
        "ATTEMPT_NOT_FOUND",
        "Attempt not found or was discarded."
      );
    }

    return NextResponse.json(
      { attemptId, summary },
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