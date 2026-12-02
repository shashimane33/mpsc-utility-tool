import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { requireAttemptFeatureContext } from "@/features/prep/server/attemptAccess";
import {
  computeRemainingSeconds,
  pauseAttempt,
  resumeAttempt,
} from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await context.params;
    const { user, db, attempt } = await requireAttemptFeatureContext(attemptId);

    const body = (await request.json().catch(() => null)) as {
      action?: unknown;
      remainingSeconds?: unknown;
    } | null;

    if (body?.action !== "pause" && body?.action !== "resume") {
      throw new PrepHttpError(
        400,
        "BAD_REQUEST",
        "action must be 'pause' or 'resume'."
      );
    }

    const clientRemainingSeconds =
      typeof body.remainingSeconds === "number" &&
      Number.isFinite(body.remainingSeconds) &&
      body.remainingSeconds >= 0
        ? Math.floor(body.remainingSeconds)
        : undefined;

    const updated =
      body.action === "pause"
        ? await pauseAttempt(db, user.id, attemptId, {
            clientRemainingSeconds,
            existingAttempt: attempt,
          })
        : await resumeAttempt(db, user.id, attemptId, {
            clientRemainingSeconds,
            existingAttempt: attempt,
          });

    if (!updated) {
      throw new PrepHttpError(
        409,
        "INVALID_STATE_TRANSITION",
        `Cannot ${body.action} this attempt in its current state.`
      );
    }

    return NextResponse.json(
      {
        status: updated.status,
        remainingSeconds: computeRemainingSeconds(updated),
        deadlineAt: updated.deadline_at,
        pausedAt: updated.paused_at,
        version: updated.version,
      },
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