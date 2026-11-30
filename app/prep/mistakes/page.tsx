/**
 * @file app/prep/mistakes/page.tsx
 * @description
 * Private, server-guarded Mistake Notebook route (`noindex` via robots.ts).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedPrepUser } from "@/features/prep/server/authGuard";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { isPrepFeatureEnabled } from "@/features/prep/repositories/featureFlagRepository";
import { listUserMistakeItems } from "@/features/prep/repositories/studyToolsRepository";
import { MistakeNotebookView } from "@/features/prep/components/MistakeNotebookView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mistake Notebook | MPSC Prep",
  robots: { index: false, follow: false },
};

export default async function MistakeNotebookPage() {
  const user = await getAuthenticatedPrepUser();
  if (!user) {
    redirect(`/auth/login?next=${encodeURIComponent("/prep/mistakes")}`);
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

  const enabled = await isPrepFeatureEnabled(db, "prep_mistake_notebook");
  if (!enabled) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Mistake Notebook Temporarily Paused
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Mistake Notebook is currently disabled for maintenance.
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

  const { items, summary } = await listUserMistakeItems(db, user.id, {
    status: "all",
  });

  return <MistakeNotebookView initialItems={items} initialSummary={summary} />;
}
