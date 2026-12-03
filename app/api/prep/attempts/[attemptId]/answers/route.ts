import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { requireAttemptFeatureContext } from "@/features/prep/server/attemptAccess";
import {
  upsertAttemptAnswersBatch,
  type AnswerUpsertInput,
  type AttemptLanguage,
} from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await context.params;
    const { user, db, attempt } = await requireAttemptFeatureContext(attemptId);

    const body = (await request.json().catch(() => null)) as {
      language?: unknown;
      answers?: unknown;
    } | null;

    if (!body || !Array.isArray(body.answers)) {
      throw new PrepHttpError(400, "BAD_REQUEST", "answers array is required.");
    }

    const answers: AnswerUpsertInput[] = [];
    for (const raw of body.answers) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      if (typeof item.attemptQuestionId !== "string") continue;

      const selectedOption =
        item.selectedOption === null || item.selectedOption === undefined
          ? null
          : typeof item.selectedOption === "number" &&
              Number.isInteger(item.selectedOption) &&
              item.selectedOption >= 1
            ? item.selectedOption
            : null;

      answers.push({
        attemptQuestionId: item.attemptQuestionId,
        selectedOption,
        isVisited: Boolean(item.isVisited),
        isMarkedForReview: Boolean(item.isMarkedForReview),
        isPracticeSubmitted: Boolean(item.isPracticeSubmitted),
        clientRevision:
          typeof item.clientRevision === "number" &&
          Number.isInteger(item.clientRevision) &&
          item.clientRevision >= 0
            ? item.clientRevision
            : 0,
        idempotencyKey:
          typeof item.idempotencyKey === "string"
            ? item.idempotencyKey
            : undefined,
      });
    }

    const language: AttemptLanguage | undefined =
      body.language === "en" ? "en" : body.language === "mr" ? "mr" : undefined;

    const result = await upsertAttemptAnswersBatch(db, user.id, attemptId, {
      language,
      answers,
      existingAttempt: attempt,
    });

    if (!result) {
      throw new PrepHttpError(
        409,
        "ATTEMPT_NOT_EDITABLE",
        "Attempt not found or already closed."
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