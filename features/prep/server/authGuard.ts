import { cache } from "react";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  getPrepFeatureFlag,
  type PrepFeatureKey,
} from "@/features/prep/repositories/featureFlagRepository";
import { extractGoogleProfileMetadata } from "@/features/prep/domain/profile";
import type { D1DatabaseLike } from "@/lib/cloudflare/d1";

export interface PrepUserIdentity {
  id: string;
  email: string | null;
  fullName?: string | null;
  avatarUrl?: string | null;
  provider?: "google" | "email";
  memberSince?: string | null;
}

export class PrepHttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const getAuthenticatedPrepUser = cache(
  async (): Promise<PrepUserIdentity | null> => {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return null;
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    const meta = extractGoogleProfileMetadata(user);

    return {
      id: user.id,
      email: meta.email ?? user.email ?? null,
      fullName: meta.fullName,
      avatarUrl: meta.avatarUrl,
      provider: meta.provider,
      memberSince: meta.memberSince,
    };
  }
);

export const getPrepUser = getAuthenticatedPrepUser;

export async function requirePrepUser(): Promise<PrepUserIdentity> {
  const user = await getAuthenticatedPrepUser();
  if (!user) {
    throw new PrepHttpError(
      401,
      "UNAUTHENTICATED",
      "Authentication required to access this MPSC Prep feature."
    );
  }
  return user;
}

export async function requirePrepFeature(
  db: D1DatabaseLike,
  featureKey: PrepFeatureKey | string
): Promise<void> {
  const flag = await getPrepFeatureFlag(db, featureKey);
  if (!flag || flag.is_enabled !== 1) {
    throw new PrepHttpError(
      403,
      "FEATURE_DISABLED",
      `The feature '${featureKey}' is currently disabled.`
    );
  }
}

export async function requireAuthenticatedPrepContext(
  featureKey?: PrepFeatureKey | string
): Promise<{ user: PrepUserIdentity; db: D1DatabaseLike }> {
  const [user, db] = await Promise.all([requirePrepUser(), getPrepDb()]);

  if (!db) {
    throw new PrepHttpError(
      503,
      "DATABASE_UNAVAILABLE",
      "Prep database binding is unavailable in this environment."
    );
  }

  if (featureKey) {
    await requirePrepFeature(db, featureKey);
  }

  return { user, db };
}

export function toPrepErrorResponse(error: unknown): NextResponse {
  if (error instanceof PrepHttpError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status }
    );
  }

  console.error("Unhandled Prep API error:", error);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred while processing your request.",
      },
    },
    { status: 500 }
  );
}
