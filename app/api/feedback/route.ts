import { NextResponse } from "next/server";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { getAuthenticatedPrepUser } from "@/features/prep/server/authGuard";
import {
  FeedbackValidationError,
  insertFeedbackRecord,
  isFeedbackIpRateLimited,
  resolveClientIp,
  resolveFeedbackUsername,
  validateFeedbackPayload,
} from "@/features/feedback/feedbackRepository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Invalid JSON body." } },
      { status: 400, headers: { "Cache-Control": "no-store, private" } }
    );
  }

  let validated;
  try {
    validated = validateFeedbackPayload(body);
  } catch (error) {
    if (error instanceof FeedbackValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "Cache-Control": "no-store, private" } }
      );
    }
    throw error;
  }

  // Honeypot triggered: pretend success without touching D1
  if (validated.isHoneypotTriggered) {
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store, private" } }
    );
  }

  const db = await getPrepDb();
  if (!db) {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "Feedback database is unavailable in this environment.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store, private" } }
    );
  }

  try {
    const ipAddress = resolveClientIp(request.headers);
    const rateLimited = await isFeedbackIpRateLimited(db, ipAddress);
    if (rateLimited) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message:
              "Too many feedback submissions. Please wait a few minutes before trying again.",
          },
        },
        { status: 429, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const user = await getAuthenticatedPrepUser();
    const { userId, username } = await resolveFeedbackUsername(db, user);

    await insertFeedbackRecord(db, {
      category: validated.category,
      message: validated.message,
      pageUrl: validated.pageUrl,
      questionId: validated.questionId,
      userId,
      username,
      ipAddress,
    });

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("Failed to save feedback:", error);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Could not save feedback right now. Please try again.",
        },
      },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
