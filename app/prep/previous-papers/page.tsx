import type { Metadata } from "next";
import Link from "next/link";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  listPublishedExams,
  type PublishedExamSummary,
} from "@/features/prep/repositories/catalogueRepository";
import {
  buildGroupStagePath,
  getExamGroupLabel,
  getStageLabel,
} from "@/features/prep/domain/slugs";
import { PaperCard } from "@/features/prep/components/PaperCard";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "MPSC Previous Year Question Papers | MPSC.ai",
  description:
    "Browse official MPSC Previous Year Question Papers by exam group, stage, and year with subject breakdown and marking scheme.",
  alternates: {
    canonical: "/prep/previous-papers",
  },
};

function groupExamsByCategory(exams: PublishedExamSummary[]) {
  const map = new Map<string, PublishedExamSummary[]>();
  for (const exam of exams) {
    const key = `${exam.exam_code}::${exam.stage}`;
    const list = map.get(key) ?? [];
    list.push(exam);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([key, items]) => {
    const [examCode, stage] = key.split("::");
    return { examCode, stage, items };
  });
}

export default async function PreviousPapersPage() {
  const db = await getPrepDb();
  let exams: PublishedExamSummary[] = [];
  if (db) {
    try {
      exams = await listPublishedExams(db);
    } catch {
      // Unmigrated local Wrangler D1 during CI build
      exams = [];
    }
  }
  const grouped = groupExamsByCategory(exams);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs font-medium text-slate-500">
        <Link href="/prep" className="hover:text-slate-900">
          MPSC Prep
        </Link>
        <span className="mx-2">/</span>
        <span className="text-slate-900">Previous Year Papers</span>
      </nav>

      <header className="border-b border-slate-200 pb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          MPSC Previous Year Question Papers
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Select a verified paper to inspect its subject-wise question
          distribution, marking scheme, and start practicing.
        </p>
      </header>

      {grouped.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No published papers found yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Papers appear here automatically once validated and published.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {grouped.map(({ examCode, stage, items }) => {
            const group = getExamGroupLabel(examCode);
            const stageLabel = getStageLabel(stage);
            const groupHref = buildGroupStagePath(examCode, stage);

            return (
              <section key={`${examCode}-${stage}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {group.en} — {stageLabel.en}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {group.mr} • {stageLabel.mr}
                    </p>
                  </div>
                  <Link
                    href={groupHref}
                    className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                  >
                    Open {group.en} hub →
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((exam) => (
                    <PaperCard key={exam.id} exam={exam} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}