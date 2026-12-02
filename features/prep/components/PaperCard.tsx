import { LockedLink } from "@/components/LockedLink";
import {
  buildPaperPath,
  getExamGroupLabel,
  getStageLabel,
} from "@/features/prep/domain/slugs";
import type { PublishedExamSummary } from "@/features/prep/repositories/catalogueRepository";

interface PaperCardProps {
  exam: PublishedExamSummary;
}

export function PaperCard({ exam }: PaperCardProps) {
  const groupLabel = getExamGroupLabel(exam.exam_code);
  const stageLabel = getStageLabel(exam.stage);
  const href = buildPaperPath(exam.exam_code, exam.stage, exam.exam_year, exam.slug);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-shadow hover:shadow-md sm:p-6">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/70">
            {exam.exam_year} • {stageLabel.en}
          </span>
          {exam.question_paper_code && (
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {exam.question_paper_code.replace(/_/g, " ")}
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold leading-snug text-slate-900">
          {exam.title}
        </h3>
        <p className="mt-1 text-sm font-medium text-amber-700">
          {groupLabel.mr} • {stageLabel.mr}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {exam.total_questions} Questions
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {exam.duration_minutes} Mins
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            +{exam.marks_positive_default} / -{exam.marks_negative_default}
          </span>
        </div>
      </div>

      <div className="mt-5 pt-2">
        <LockedLink
          href={href}
          pendingLabel="Opening Paper..."
          className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
        >
          <span>View Paper Details</span>
          <span aria-hidden="true">→</span>
        </LockedLink>
      </div>
    </article>
  );
}