import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthenticatedPrepUser } from "@/features/prep/server/authGuard";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { getAttemptWithQuestions } from "@/features/prep/repositories/attemptRepository";
import { getUserBookmarkedQuestionIds } from "@/features/prep/repositories/studyToolsRepository";
import { serializeAttemptResponse } from "@/features/prep/server/attemptSerializer";
import { AttemptResultView } from "@/features/prep/components/attempt/AttemptResultView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Attempt Result | MPSC Prep",
  robots: { index: false, follow: false },
};

interface ResultPageProps {
  params: Promise<{ attemptId: string }>;
}

export default async function AttemptResultPage({ params }: ResultPageProps) {
  const { attemptId } = await params;

  const user = await getAuthenticatedPrepUser();
  if (!user) {
    redirect(
      `/auth/login?next=${encodeURIComponent(`/prep/attempts/${attemptId}/result`)}`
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

  const data = await getAttemptWithQuestions(db, user.id, attemptId);
  if (!data) {
    notFound();
  }

  if (
    data.attempt.status === "in_progress" ||
    data.attempt.status === "paused"
  ) {
    redirect(`/prep/attempts/${attemptId}`);
  }

  if (data.attempt.status === "discarded") {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Attempt Discarded</h1>
        <p className="mt-2 text-sm text-slate-600">
          Discarded attempts do not have a final score report.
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

  const bookmarkedIds = await getUserBookmarkedQuestionIds(
    db,
    user.id,
    data.questions.map((q) => q.source_question_id)
  );
  const serialized = serializeAttemptResponse(
    data.attempt,
    data.questions,
    undefined,
    bookmarkedIds
  );
  return <AttemptResultView payload={serialized} />;
}