/**
 * @file app/prep/custom-practice/page.tsx
 * @description
 * Private, server-guarded Custom PYQ Practice Builder route (`noindex` via robots.ts).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedPrepUser } from "@/features/prep/server/authGuard";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { isPrepFeatureEnabled } from "@/features/prep/repositories/featureFlagRepository";
import { getCustomPracticeMetadata } from "@/features/prep/repositories/customPracticeRepository";
import { CustomPracticeBuilder } from "@/features/prep/components/CustomPracticeBuilder";
import {
  buildCustomPracticeQueryString,
  parseCustomPracticeSearchParams,
  type CustomPracticeRouteSearchParams,
} from "@/features/prep/domain/customPracticeFilters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom PYQ Practice Builder | MPSC Prep",
  robots: { index: false, follow: false },
};

export default async function CustomPracticePage({
  searchParams,
}: {
  searchParams: Promise<CustomPracticeRouteSearchParams>;
}) {
  const resolvedParams = await searchParams;
  const user = await getAuthenticatedPrepUser();
  if (!user) {
    const qs = buildCustomPracticeQueryString(resolvedParams);
    const nextPath = qs
      ? `/prep/custom-practice?${qs}`
      : "/prep/custom-practice";
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  const db = await getPrepDb();
  if (!db) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Database Unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The MPSC Prep database is not attached in this local runtime.
        </p>
      </main>
    );
  }

  const enabled = await isPrepFeatureEnabled(db, "prep_custom_practice");
  if (!enabled) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Custom Practice Temporarily Paused
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Custom PYQ Practice is currently disabled for maintenance.
        </p>
        <Link
          href="/prep"
          className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to MPSC Prep
        </Link>
      </main>
    );
  }

  const meta = await getCustomPracticeMetadata(db, user.id);
  const initialFilters = parseCustomPracticeSearchParams(
    resolvedParams,
    meta.maxQuestionsPerSession
  );

  return (
    <CustomPracticeBuilder
      initialMeta={meta}
      initialFilters={initialFilters}
    />
  );
}
