import type { Metadata } from "next";
import Link from "next/link";
import { LockedLink } from "@/components/LockedLink";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { listPublishedGroupStages } from "@/features/prep/repositories/catalogueRepository";
import {
  buildGroupStagePath,
  getExamGroupLabel,
  getStageLabel,
} from "@/features/prep/domain/slugs";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "MPSC Prep — Group C Prelims PYQ Papers & Mock Practice | MPSC.ai",
  description:
    "Practice verified MPSC Group C Prelims previous year question papers (2018–2025) in timed Exam Mode or Practice Mode with bilingual Marathi/English toggle, official +1.0/-0.25 negative marking, and Mistake Notebook.",
  keywords: [
    "MPSC Group C Prelims PYQ",
    "MPSC Group C previous year papers",
    "MPSC Prep",
    "MPSC Combine Group C practice test",
    "MPSC PYQ mock test Marathi English",
  ],
  alternates: {
    canonical: "/prep",
  },
  openGraph: {
    title: "MPSC Prep — Official Group C Prelims PYQs & Practice",
    description:
      "Solve verified MPSC Group C Prelims previous year papers in Marathi & English with Exam Mode, Practice Mode, Custom PYQ Drills, and Mistake Notebook.",
    url: "/prep",
    siteName: "MPSC.ai",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MPSC Prep — Official Group C Prelims PYQs & Practice | MPSC.ai",
    description:
      "Practice official MPSC Group C Prelims papers in Marathi & English with +1.0/-0.25 scoring and Mistake Notebook.",
  },
};

const PREP_HUB_FAQS = [
  {
    question: "Where can I practice MPSC Group C Prelims previous year question papers online?",
    answer:
      "On MPSC.ai/prep, you can solve verified MPSC Combined Group C Prelims previous year question papers in both timed Exam Mode (with strict answer-key hiding until submission) and instant-feedback Practice Mode.",
  },
  {
    question: "Are MPSC Prep question papers available in both Marathi and English?",
    answer:
      "Yes. Every published paper and the 25-question free mock test support instant in-place Marathi (मराठी) and English language switching without resetting your selected answers.",
  },
  {
    question: "How is negative marking calculated in MPSC Group C Prelims practice?",
    answer:
      "MPSC Prep applies official MPSC scoring: +1.0 mark for each correct answer, -0.25 mark penalty for each incorrect answer, and 0 marks for unattempted or officially cancelled questions.",
  },
  {
    question: "Can I try a free MPSC Group C mock test without creating an account?",
    answer:
      "Yes. You can start the 15-minute Free Mock Test (/prep/sample) with 25 real MPSC Group C Prelims PYQs immediately without signing in.",
  },
] as const;

export default async function PrepHubPage() {
  const db = await getPrepDb();
  let groupStages: Awaited<ReturnType<typeof listPublishedGroupStages>> = [];
  if (db) {
    try {
      groupStages = await listPublishedGroupStages(db);
    } catch {
      // Unmigrated local Wrangler D1 during CI build
      groupStages = [];
    }
  }

  const prepHubJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "MPSC Prep — Official Previous Year Papers & Practice",
        url: "https://mpsc.ai/prep",
        description:
          "Official MPSC Group C Prelims previous year question papers, timed Exam Mode, Practice Mode, Custom PYQ Practice Builder, and Mistake Notebook.",
        inLanguage: ["en-IN", "mr-IN"],
      },
      {
        "@type": "FAQPage",
        mainEntity: PREP_HUB_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(prepHubJsonLd) }}
      />
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
          MPSC Prep • Bilingual (मराठी / English)
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Official MPSC Previous Year Papers &amp; Exam Practice
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Solve verified MPSC question papers with official negative marking,
          subject-wise breakdowns, and account-synced progress tracking.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center md:gap-3">
          <LockedLink
            href="/prep/previous-papers"
            pendingLabel="Opening Papers..."
            className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#e56000]"
          >
            <span>Browse Previous Year Papers</span>
            <span aria-hidden="true">→</span>
          </LockedLink>
          <LockedLink
            href="/prep/sample"
            aria-label="Start 15-Min Free Mock"
            pendingLabel="Starting Mock..."
            className="inline-flex min-h-[44px] flex-col items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-amber-950 transition-colors hover:bg-amber-100 md:items-start md:px-4 md:text-left"
          >
            <span className="text-xs font-semibold leading-tight md:hidden">
              15-Min Free Mock
            </span>
            <span className="hidden text-sm font-semibold leading-tight md:inline">
              Start 15-Min Free Mock
            </span>
            <span className="hidden text-[11px] font-medium text-amber-800 md:inline">
              25 real Group C PYQs • No sign-in required
            </span>
          </LockedLink>
          <LockedLink
            href="/prep/custom-practice"
            aria-label="Custom PYQ Practice"
            pendingLabel="Opening..."
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-3 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-slate-800 md:px-4 md:text-sm"
          >
            <span className="md:hidden">Custom Practice</span>
            <span className="hidden md:inline">Custom PYQ Practice</span>
          </LockedLink>
        </div>

        {/* Mobile Secondary Quick Links */}
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 lg:hidden">
          <Link
            href="/prep/my-preparation"
            aria-label="My Preparation"
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50/80 px-2 py-1.5 text-center text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            My Prep
          </Link>
          <Link
            href="/prep/mistakes"
            aria-label="Mistake Notebook"
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50/80 px-2 py-1.5 text-center text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            Mistakes
          </Link>
          <Link
            href="/prep/bookmarks"
            aria-label="Saved Bookmarks"
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50/80 px-2 py-1.5 text-center text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            Bookmarks
          </Link>
        </div>

        {/* Desktop Secondary Quick-Link Strip */}
        <div className="mt-4 hidden flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600 lg:flex">
          <Link
            href="/prep/my-preparation"
            className="transition-colors hover:text-slate-950"
          >
            My Preparation
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            •
          </span>
          <Link
            href="/prep/mistakes"
            className="transition-colors hover:text-slate-950"
          >
            Mistake Notebook
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            •
          </span>
          <Link
            href="/prep/bookmarks"
            className="transition-colors hover:text-slate-950"
          >
            Saved Bookmarks
          </Link>
          <span className="ml-auto text-[11px] text-slate-500">
            Sign-in required to save attempts, bookmarks, and Mistake Notebook.
          </span>
        </div>

        <p className="mt-2.5 text-[11px] font-medium text-slate-500 lg:hidden">
          Sign-in required to save attempts, bookmarks, and Mistake Notebook.
        </p>
      </section>

      {/* Core Modules */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          How MPSC Prep Works
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              Official Papers
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900">
              Exam &amp; Practice Modes
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Simulate real timed exams with strict answer-key hiding, or learn
              question-by-question in Practice Mode.
            </p>
          </div>

          <Link
            href="/prep/custom-practice"
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-colors hover:border-indigo-300 sm:p-6"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Targeted Drills
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900">
              Custom PYQ Practice →
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Filter by exam, year, and subject to build balanced practice sets
              from verified previous year questions.
            </p>
          </Link>

          <Link
            href="/prep/my-preparation"
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-colors hover:border-emerald-300 sm:p-6"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Retention
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900">
              My Preparation &amp; Mistake Notebook →
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Track subject accuracy, resume unfinished sessions, and turn weak
              questions into improved mastery.
            </p>
          </Link>
        </div>
      </section>

      {/* Live D1 Exam Groups */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Available Exam Catalogues
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Published papers verified against official MPSC final answer keys.
            </p>
          </div>
          <Link
            href="/prep/previous-papers"
            className="text-sm font-semibold text-[#EA580C] hover:text-[#FF6B00]"
          >
            View all papers →
          </Link>
        </div>

        {groupStages.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-center text-sm text-slate-600">
            Verified papers are being published. Check back shortly.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {groupStages.map((item) => {
              const group = getExamGroupLabel(item.exam_code);
              const stage = getStageLabel(item.stage);
              const href = buildGroupStagePath(item.exam_code, item.stage);
              const yearRange =
                item.min_year === item.max_year
                  ? `${item.min_year}`
                  : `${item.min_year}–${item.max_year}`;

              return (
                <Link
                  key={`${item.exam_code}-${item.stage}`}
                  href={href}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-all hover:border-amber-300 hover:shadow-md sm:p-6"
                >
                  <div>
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {yearRange}
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-amber-700">
                      {group.en} — {stage.en}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {group.mr} • {stage.mr}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">
                    <span>
                      {item.paper_count}{" "}
                      {item.paper_count === 1 ? "Paper" : "Papers"} Available
                    </span>
                    <span aria-hidden="true">→</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* SEO & Aspirant FAQ */}
      <section className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Frequently Asked Questions — MPSC Group C Prelims PYQs
        </h2>
        <dl className="mt-4 divide-y divide-slate-100">
          {PREP_HUB_FAQS.map((faq) => (
            <div key={faq.question} className="py-3.5 first:pt-0 last:pb-0">
              <dt className="text-sm font-bold text-slate-900">
                {faq.question}
              </dt>
              <dd className="mt-1 text-sm leading-relaxed text-slate-600">
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}