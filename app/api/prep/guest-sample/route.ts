import { NextResponse } from "next/server";
import { queryAll } from "@/lib/cloudflare/d1";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  PrepHttpError,
  requirePrepFeature,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import { parseQuestionLangJson } from "@/features/prep/domain/questionParser";
import type { SerializedAttemptQuestion } from "@/features/prep/server/attemptSerializer";

export const dynamic = "force-dynamic";

const PUBLIC_CACHE = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
};
const GUEST_SAMPLE_DURATION_SECONDS = 900;

interface RawGuestSampleRow {
  display_order: number;
  question_id: string;
  q_no: number;
  subject: string;
  topic: string | null;
  marks_positive: number;
  marks_negative: number;
  has_image: number;
  image_url: string | null;
  image_description: string | null;
  marathi_json: string;
  english_json: string;
  is_canceled: number;
}

export async function GET() {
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

    // Intentionally excludes correct_option and explanation so keys never leak to the browser
    const rows = await queryAll<RawGuestSampleRow>(
      db,
      `SELECT
         gs.display_order,
         q.id AS question_id,
         q.q_no,
         q.subject,
         q.topic,
         q.marks_positive,
         q.marks_negative,
         q.has_image,
         q.image_url,
         q.image_description,
         q.marathi_json,
         q.english_json,
         q.is_canceled
       FROM prep_guest_sample_questions gs
       INNER JOIN pyq_questions q ON q.id = gs.question_id
       INNER JOIN pyq_exams e ON e.id = q.exam_id
       WHERE e.publication_status = 'published'
       ORDER BY gs.display_order ASC`
    );

    const questions: SerializedAttemptQuestion[] = rows.map((row) => ({
      attemptQuestionId: row.question_id,
      sourceQuestionId: row.question_id,
      originalQNo: row.q_no,
      displayOrder: row.display_order,
      subject: row.subject,
      topic: row.topic,
      marksPositive: row.marks_positive,
      marksNegative: row.marks_negative,
      hasImage: row.has_image === 1,
      imageUrl: row.image_url,
      imageDescription: row.image_description,
      marathi: parseQuestionLangJson(row.marathi_json),
      english: parseQuestionLangJson(row.english_json),
      isCanceled: row.is_canceled === 1,
      correctOption: null,
      selectedOption: null,
      isVisited: row.display_order === 1,
      isMarkedForReview: false,
      isPracticeSubmitted: false,
      isBookmarked: false,
      clientRevision: 0,
    }));

    return NextResponse.json(
      {
        durationSeconds: GUEST_SAMPLE_DURATION_SECONDS,
        questions,
      },
      { status: 200, headers: PUBLIC_CACHE }
    );
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
