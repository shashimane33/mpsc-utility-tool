/**
 * @file app/api/prep/mistakes/route.ts
 * @description
 * Server-guarded Mistake Notebook listing endpoint (`GET`).
 * Supports `status` (`needs_practice` | `improved` | `all`), `missReason`
 * (`all` | `wrong` | `unattempted`), and `subject` filters.
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  requireAuthenticatedPrepContext,
  toPrepErrorResponse,
} from "@/features/prep/server/authGuard";
import {
  listUserMistakeItems,
  type MistakeMissReasonFilter,
  type MistakeStatusFilter,
} from "@/features/prep/repositories/studyToolsRepository";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

function parseStatus(raw: string | null): MistakeStatusFilter {
  if (raw === "needs_practice" || raw === "improved" || raw === "all") {
    return raw;
  }
  return "all";
}

function parseMissReason(raw: string | null): MistakeMissReasonFilter {
  if (raw === "wrong" || raw === "unattempted" || raw === "all") {
    return raw;
  }
  return "all";
}

export async function GET(request: NextRequest) {
  try {
    const { user, db } = await requireAuthenticatedPrepContext(
      "prep_mistake_notebook"
    );

    const status = parseStatus(request.nextUrl.searchParams.get("status"));
    const missReason = parseMissReason(
      request.nextUrl.searchParams.get("missReason")
    );
    const subject = request.nextUrl.searchParams.get("subject") ?? undefined;

    const data = await listUserMistakeItems(db, user.id, {
      status,
      missReason,
      subject,
    });

    return NextResponse.json(data, { status: 200, headers: NO_STORE });
  } catch (error) {
    const res = toPrepErrorResponse(error);
    res.headers.set("Cache-Control", "no-store, private");
    return res;
  }
}
