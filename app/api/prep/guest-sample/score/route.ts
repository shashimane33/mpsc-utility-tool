import { NextResponse } from "next/server";
import { queryAll } from "@/lib/cloudflare/d1";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  PrepHttpError,
  requirePrepFeature,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { scoreAttemptQuestions } from "@/features/prep/domain/attemptScoring";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

interface RawCanonicalAnswerRow {
  question_id: string;
  subject: string;
  marks_positive: number;
  marks_negative: number;
  correct_option: number | null;
  is_canceled: number;
}

export async function POST(request: Request) {
  try {
    const db = await getPrepDb();
    if (!db) {
      throw new PrepHttpError(
        503,
        "DATABASE_UNAVAILABLE",
        "Prep database binding is unavailable in this environment."
      );
    }

    await requirePrepFeature(db, "prep_guest_sample");

    let body: { answers?: unknown };
    try {
      body = (await request.json()) as { answers?: unknown };
    } catch {
      throw new PrepHttpError(400, "VALIDATION_ERROR", "Invalid JSON payload.");
    }

    if (
      !body ||
      typeof body.answers !== "object" ||
      body.answers === null ||
      Array.isArray(body.answers)
    ) {
      throw new PrepHttpError(
        400,
        "VALIDATION_ERROR",
        "Expected 'answers' map keyed by questionId."
      );
    }

    const rawAnswers = body.answers as Record<string, unknown>;
    const rows = await queryAll<RawCanonicalAnswerRow>(
      db,
      `SELECT
         q.id AS question_id,
         q.subject,
         q.marks_positive,
         q.marks_negative,
         q.correct_option,
         q.is_canceled
       FROM prep_guest_sample_questions gs
       INNER JOIN pyq_questions q ON q.id = gs.question_id
       INNER JOIN pyq_exams e ON e.id = q.exam_id
       WHERE e.publication_status = 'published'
       ORDER BY gs.display_order ASC`
    );

    const summary = scoreAttemptQuestions(
      rows.map((row) => {
        const val = rawAnswers[row.question_id];
        const selectedOption =
          typeof val === "number" && Number.isInteger(val) && val >= 1 && val <= 4
            ? val
            : null;
        return {
          questionId: row.question_id,
          subject: row.subject,
          selectedOption,
          correctOption: row.correct_option,
          isCanceled: row.is_canceled === 1,
          marksPositive: row.marks_positive,
          marksNegative: row.marks_negative,
        };
      })
    );

    const answerKeys: Record<string, number | null> = {};
    for (const row of rows) {
      answerKeys[row.question_id] = row.is_canceled === 1 ? null : row.correct_option;
    }

    return NextResponse.json(
      { summary, answerKeys },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
