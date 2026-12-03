import { NextResponse, type NextRequest } from "next/server";
import {
  PrepHttpError,
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import {
  PrepProfileValidationError,
  getUserProfile,
  upsertUserProfile,
  type UpsertPrepUserProfileInput,
} from "@/features/prep/repositories/profileRepository";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
    const { user, db } = await requireAuthenticatedPrepContext();
    const profile = await getUserProfile(db, user.id, {
      email: user.email,
      fullName: user.fullName ?? null,
    });
    return NextResponse.json(
      {
        profile,
        authMeta: {
          email: user.email,
          provider: user.provider ?? "email",
          avatarUrl: user.avatarUrl ?? null,
          memberSince: user.memberSince ?? null,
        },
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext();
    const body = (await request.json().catch(() => null)) as
      | UpsertPrepUserProfileInput
      | null;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new PrepHttpError(400, "BAD_REQUEST", "Invalid JSON payload.");
    }

    const profile = await upsertUserProfile(db, user.id, {
      ...body,
      email: user.email ?? body.email,
    });
    return NextResponse.json(
      { profile },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const mapped =
      error instanceof PrepProfileValidationError
        ? new PrepHttpError(400, "INVALID_PROFILE", error.message)
        : error;
    const res = toPrepErrorResponse(mapped);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
