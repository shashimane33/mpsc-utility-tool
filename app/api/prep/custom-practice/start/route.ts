/**
 * @file app/api/prep/custom-practice/start/route.ts
 * @description
 * Validates Custom PYQ Practice filters, enforces the 4-session active cap
 * (supporting `autoDiscardOldest` and `replaceAttemptId` for Restart flows),
 * allocates questions via water-filling + unseen-first sampling, and snapshots
 * a Practice Mode attempt (`attempt_kind = 'custom_practice'`, `mode = 'practice'`).
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import {
  createCustomPracticeAttempt,
  CustomPracticeError,
} from "@/features/prep/repositories/customPracticeRepository";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function POST(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_custom_practice"
    );

    const body = (await request.json().catch(() => null)) as {
      examCode?: unknown;
      stage?: unknown;
      years?: unknown;
      subjects?: unknown;
      requestedCount?: unknown;
      language?: unknown;
      autoDiscardOldest?: unknown;
      replaceAttemptId?: unknown;
    } | null;

    if (
      !body ||
      typeof body.requestedCount !== "number" ||
      !Number.isInteger(body.requestedCount)
    ) {
      throw new PrepHttpError(
        400,
        "BAD_REQUEST",
        "requestedCount (integer) is required."
      );
    }

    const years = Array.isArray(body.years)
      ? body.years.filter(
          (y): y is number => typeof y === "number" && Number.isInteger(y)
        )
      : [];

    const subjects = Array.isArray(body.subjects)
      ? body.subjects.filter((s): s is string => typeof s === "string")
      : [];

    const language: AttemptLanguage = body.language === "en" ? "en" : "mr";

    try {
      const result = await createCustomPracticeAttempt(db, user.id, {
        examCode: typeof body.examCode === "string" ? body.examCode : null,
        stage: typeof body.stage === "string" ? body.stage : null,
        years,
        subjects,
        requestedCount: body.requestedCount,
        language,
        autoDiscardOldest: body.autoDiscardOldest === true,
        replaceAttemptId:
          typeof body.replaceAttemptId === "string"
            ? body.replaceAttemptId
            : undefined,
      });

      return NextResponse.json(result, { status: 201, headers: NO_STORE });
    } catch (err) {
      if (err instanceof CustomPracticeError) {
        if (err.code === "CUSTOM_ATTEMPT_CAP_REACHED") {
          return NextResponse.json(
            {
              error: {
                code: "CONFLICT_ACTIVE_ATTEMPT",
                message: err.message,
                details: err.details,
              },
            },
            { status: 409, headers: NO_STORE }
          );
        }
        if (err.code === "INVALID_COUNT" || err.code === "NO_SUBJECTS") {
          throw new PrepHttpError(400, err.code, err.message);
        }
        if (err.code === "INSUFFICIENT_POOL") {
          throw new PrepHttpError(422, err.code, err.message);
        }
        if (err.code === "REPLACE_ATTEMPT_NOT_FOUND") {
          throw new PrepHttpError(404, err.code, err.message);
        }
      }
      throw err;
    }
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
