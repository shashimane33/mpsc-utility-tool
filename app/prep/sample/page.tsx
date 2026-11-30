import type { Metadata } from "next";
import Link from "next/link";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { isPrepFeatureEnabled } from "@/features/prep/repositories/featureFlagRepository";
import { GuestSampleRunner } from "@/features/prep/components/GuestSampleRunner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Free 25-Question Guest Sample | MPSC Prep",
  description:
    "Try a free 15-minute, 25-question MPSC Group C Prelims sample test with instant scoring and bilingual Marathi/English support — no sign-in required.",
  alternates: {
    canonical: "/prep/sample",
  },
};

export default async function GuestSamplePage() {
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

  const enabled = await isPrepFeatureEnabled(db, "prep_guest_sample");
  if (!enabled) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Guest Sample Temporarily Unavailable
        </h1>
        <Link
          href="/prep"
          className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to MPSC Prep
        </Link>
      </main>
    );
  }

  return <GuestSampleRunner />;
}
