import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { requireAttemptFeatureContext } from "@/features/prep/server/attemptAccess";
import { checkPracticeQuestion } from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await context.params;
    const { user, db, attempt } = await requireAttemptFeatureContext(attemptId);

    const body = (await request.json().catch(() => null)) as {
      attemptQuestionId?: unknown;
      selectedOption?: unknown;
      clientRevision?: unknown;
    } | null;

    if (
      !body ||
      typeof body.attemptQuestionId !== "string" ||
      typeof body.selectedOption !== "number" ||
      !Number.isInteger(body.selectedOption) ||
      body.selectedOption < 1
    ) {
      throw new PrepHttpError(
        400,
        "BAD_REQUEST",
        "attemptQuestionId and valid selectedOption are required."
      );
    }

    const clientRevision =
      typeof body.clientRevision === "number" &&
      Number.isInteger(body.clientRevision) &&
      body.clientRevision >= 0
        ? body.clientRevision
        : 1;

    const result = await checkPracticeQuestion(
      db,
      user.id,
      attemptId,
      body.attemptQuestionId,
      body.selectedOption,
      clientRevision,
      { existingAttempt: attempt }
    );

    if (!result) {
      throw new PrepHttpError(
        404,
        "PRACTICE_CHECK_FAILED",
        "Active practice attempt or question not found."
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}