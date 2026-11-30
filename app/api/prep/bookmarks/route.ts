/**
 * @file app/api/prep/bookmarks/route.ts
 * @description
 * Server-guarded Bookmarks CRUD endpoints (`GET`, `POST`, `DELETE`).
 * Enforces Supabase identity (`requirePrepUser()`), D1 `prep_bookmarks` feature flag,
 * published-question validation, and `Cache-Control: no-store, private`.
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import {
  listUserBookmarks,
  removeBookmark,
  upsertBookmark,
} from "@/features/prep/repositories/studyToolsRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

export async function GET(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext("prep_bookmarks");
    const subject = request.nextUrl.searchParams.get("subject") ?? undefined;
    const examId = request.nextUrl.searchParams.get("examId") ?? undefined;

    const data = await listUserBookmarks(db, user.id, { subject, examId });
    return NextResponse.json(data, { status: 200, headers: NO_STORE });
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext("prep_bookmarks");
    const body = (await request.json().catch(() => null)) as {
      questionId?: unknown;
    } | null;

    if (!body || typeof body.questionId !== "string" || !body.questionId.trim()) {
      throw new PrepHttpError(400, "BAD_REQUEST", "questionId is required.");
    }

    const questionId = body.questionId.trim();
    const result = await upsertBookmark(db, user.id, questionId);

    if (!result.foundPublishedQuestion) {
      throw new PrepHttpError(
        404,
        "QUESTION_NOT_FOUND",
        "Published question not found."
      );
    }

    return NextResponse.json(
      { questionId, bookmarked: true, created: result.created },
      { status: result.created ? 201 : 200, headers: NO_STORE }
    );
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext("prep_bookmarks");
    const queryQuestionId = request.nextUrl.searchParams.get("questionId");
    const body = !queryQuestionId
      ? ((await request.json().catch(() => null)) as {
          questionId?: unknown;
        } | null)
      : null;

    const rawId =
      queryQuestionId ??
      (body && typeof body.questionId === "string" ? body.questionId : null);

    if (!rawId || !rawId.trim()) {
      throw new PrepHttpError(400, "BAD_REQUEST", "questionId is required.");
    }

    const questionId = rawId.trim();
    const removed = await removeBookmark(db, user.id, questionId);

    return NextResponse.json(
      { questionId, bookmarked: false, removed },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
