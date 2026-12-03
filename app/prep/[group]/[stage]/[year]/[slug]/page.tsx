import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { getPublishedExamDetail } from "@/features/prep/repositories/catalogueRepository";
import { isPrepFeatureEnabled } from "@/features/prep/repositories/featureFlagRepository";
import { PaperLaunchActions } from "@/features/prep/components/PaperLaunchActions";
import {
  buildGroupStagePath,
  buildPaperPath,
  getExamGroupLabel,
  getStageLabel,
} from "@/features/prep/domain/slugs";

export const revalidate = 3600;

export async function generateStaticParams() {
  return [];
}

interface PaperDetailPageProps {
  params: Promise<{
    group: string;
    stage: string;
    year: string;
    slug: string;
  }>;
}

function parseYear(raw: string): number | null {
  if (!/^\d{4}$/.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isInteger(parsed) ? parsed : null;
}

export async function generateMetadata({
  params,
}: PaperDetailPageProps): Promise<Metadata> {
  const { group, stage, year, slug } = await params;
  const examYear = parseYear(year);
  if (!examYear) {
    return { title: "Paper Not Found | MPSC.ai" };
  }

  const db = await getPrepDb();
  const detail = db
    ? await getPublishedExamDetail(db, group, stage, examYear, slug)
    : null;

  if (!detail) {
    return {
      title: "Paper Not Found | MPSC.ai",
      robots: { index: false, follow: false },
    };
  }

  const { exam } = detail;
  const groupLabel = getExamGroupLabel(exam.exam_code);
  const stageLabel = getStageLabel(exam.stage);
  const canonical = buildPaperPath(exam.exam_code, exam.stage, exam.exam_year, exam.slug);

  const title =
    exam.seo_title?.trim() ||
    `${exam.title} — Official PYQ Paper & Subject Breakdown | MPSC.ai`;
  const description =
    exam.seo_description?.trim() ||
    `Practice ${exam.title} (${groupLabel.mr} ${stageLabel.mr}) with ${detail.actual_question_count} verified questions, +${exam.marks_positive_default}/-${exam.marks_negative_default} marking scheme, and subject-wise analysis.`;

  return {
    title,
    description,
    keywords: [
      exam.title,
      `MPSC ${groupLabel.en} ${stageLabel.en} ${exam.exam_year}`,
      `MPSC ${groupLabel.en} ${exam.exam_year} question paper`,
      "MPSC PYQ practice",
    ],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "MPSC.ai",
      locale: "en_IN",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PaperDetailPage({ params }: PaperDetailPageProps) {
  const { group, stage, year, slug } = await params;
  const examYear = parseYear(year);

  if (!examYear) {
    notFound();
  }

  const db = await getPrepDb();
  const [detail, isPapersEnabled] = await Promise.all([
    db ? getPublishedExamDetail(db, group, stage, examYear, slug) : Promise.resolve(null),
    db ? isPrepFeatureEnabled(db, "prep_previous_papers") : Promise.resolve(true),
  ]);

  if (!detail) {
    notFound();
  }

  const { exam, subjects, actual_question_count, canceled_question_count } = detail;
  const scoredCount = actual_question_count - canceled_question_count;
  const groupLabel = getExamGroupLabel(exam.exam_code);
  const stageLabel = getStageLabel(exam.stage);
  const groupStageHref = buildGroupStagePath(exam.exam_code, exam.stage);
  const canonicalPath = buildPaperPath(
    exam.exam_code,
    exam.stage,
    exam.exam_year,
    exam.slug
  );

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MPSC Prep", item: "https://mpsc.ai/prep" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Previous Year Papers",
            item: "https://mpsc.ai/prep/previous-papers",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: `${groupLabel.en} ${stageLabel.en}`,
            item: `https://mpsc.ai${groupStageHref}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: exam.title,
            item: `https://mpsc.ai${canonicalPath}`,
          },
        ],
      },
      {
        "@type": "Quiz",
        name: exam.title,
        url: `https://mpsc.ai${canonicalPath}`,
        description: `Verified MPSC ${groupLabel.en} ${stageLabel.en} (${exam.exam_year}) previous year question paper with ${actual_question_count} questions and official +${exam.marks_positive_default}/-${exam.marks_negative_default} scoring.`,
        inLanguage: ["mr-IN", "en-IN"],
        educationalAlignment: {
          "@type": "AlignmentObject",
          educationalFramework: "MPSC",
          targetName: `${groupLabel.en} ${stageLabel.en}`,
        },
        provider: {
          "@type": "Organization",
          name: "MPSC.ai",
          url: "https://mpsc.ai",
        },
      },
    ],
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500"
      >
        <Link href="/prep" className="hover:text-slate-900">
          MPSC Prep
        </Link>
        <span>/</span>
        <Link href="/prep/previous-papers" className="hover:text-slate-900">
          Previous Year Papers
        </Link>
        <span>/</span>
        <Link href={groupStageHref} className="hover:text-slate-900">
          {groupLabel.en} {stageLabel.en}
        </Link>
        <span>/</span>
        <span className="text-slate-900">{exam.exam_year}</span>
      </nav>

      {/* Paper Overview Card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
            {exam.exam_year} • {stageLabel.en}
          </span>
          {exam.question_paper_code && (
            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase text-slate-700">
              {exam.question_paper_code.replace(/_/g, " ")}
            </span>
          )}
          {exam.advt_no && (
            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Advt: {exam.advt_no}
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {exam.title}
        </h1>
        <p className="mt-1 text-sm font-medium text-amber-700">
          {groupLabel.mr} • {stageLabel.mr} • {exam.subject_paper}
        </p>

        {/* Key Metrics */}
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">Total Questions</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">
              {actual_question_count}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">Duration</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">
              {exam.duration_minutes} mins
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">Marking Scheme</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">
              +{exam.marks_positive_default} / -{exam.marks_negative_default}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <dt className="text-xs font-medium text-slate-500">Scored Questions</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">
              {scoredCount}
            </dd>
          </div>
        </dl>

        {canceled_question_count > 0 && (
          <p className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <strong>Official Key Note:</strong> {canceled_question_count}{" "}
            {canceled_question_count === 1 ? "question was" : "questions were"}{" "}
            cancelled in the MPSC final answer key and excluded from scoring.
          </p>
        )}

        {/* Attempt Launch Actions (hydrates signed-in user session client-side) */}
        <PaperLaunchActions
          examId={detail.exam.id}
          canonicalPath={canonicalPath}
          isFeatureEnabled={isPapersEnabled}
        />
      </section>

      {/* Subject-Wise Breakdown */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Subject-Wise Question Breakdown
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Distribution of questions across subjects in this official paper.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[300px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-4">Subject</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5 text-right">Scored</th>
                <th className="py-2.5 pl-3 text-right">Cancelled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subjects.map((row) => (
                <tr key={row.subject} className="text-slate-700">
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    {row.subject}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold">
                    {row.total_questions}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {row.active_questions}
                  </td>
                  <td className="py-3 pl-3 text-right text-slate-500">
                    {row.canceled_questions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}