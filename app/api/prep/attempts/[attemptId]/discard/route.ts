import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { requireAttemptFeatureContext } from "@/features/prep/server/attemptAccess";
import { discardAttempt } from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await context.params;
    const { user, db } = await requireAttemptFeatureContext(attemptId);

    const discarded = await discardAttempt(db, user.id, attemptId);
    if (!discarded) {
      throw new PrepHttpError(
        404,
        "ATTEMPT_NOT_FOUND",
        "Active attempt not found or already closed."
      );
    }

    return NextResponse.json(
      { attemptId, discarded: true },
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