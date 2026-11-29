import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthenticatedPrepUser } from "@/features/prep/server/authGuard";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { isPrepFeatureEnabled } from "@/features/prep/repositories/featureFlagRepository";
import { getAttemptWithQuestions } from "@/features/prep/repositories/attemptRepository";
import { serializeAttemptResponse } from "@/features/prep/server/attemptSerializer";
import { AttemptRunner } from "@/features/prep/components/attempt/AttemptRunner";

export const dynamic = "force-dynamic";

interface AttemptPageProps {
  params: Promise<{ attemptId: string }>;
}

export default async function AttemptPage({ params }: AttemptPageProps) {
  const { attemptId } = await params;

  const user = await getAuthenticatedPrepUser();
  if (!user) {
    redirect(
      `/auth/login?next=${encodeURIComponent(`/prep/attempts/${attemptId}`)}`
    );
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

  const enabled = await isPrepFeatureEnabled(db, "prep_previous_papers");
  if (!enabled) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Feature Temporarily Paused
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Previous Year Paper attempts are currently disabled for maintenance.
        </p>
      </main>
    );
  }

  const data = await getAttemptWithQuestions(db, user.id, attemptId);
  if (!data) {
    notFound();
  }

  if (
    data.attempt.status === "submitted" ||
    data.attempt.status === "auto_submitted"
  ) {
    redirect(`/prep/attempts/${attemptId}/result`);
  }

  if (data.attempt.status === "discarded") {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Attempt Discarded</h1>
        <p className="mt-2 text-sm text-slate-600">
          This attempt was discarded when you started over.
        </p>
        <Link
          href="/prep/previous-papers"
          className="mt-5 inline-flex rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e56000]"
        >
          Back to Previous Year Papers
        </Link>
      </main>
    );
  }

  const serialized = serializeAttemptResponse(data.attempt, data.questions);
  return <AttemptRunner initialPayload={serialized} />;
}