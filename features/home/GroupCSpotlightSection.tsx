import Link from "next/link";
import { Calendar, CheckCircle2, FileText } from "lucide-react";
import { LockedLink } from "@/components/LockedLink";
import { GROUP_C_SPOTLIGHT_CONFIG } from "@/config/groupCSpotlight";
import { buildPaperPath } from "@/features/prep/domain/slugs";
import type { PublishedExamSummary } from "@/features/prep/repositories/catalogueRepository";

interface GroupCSpotlightSectionProps {
  papers: PublishedExamSummary[];
}

interface TimelinePaperNode {
  year: number;
  href: string;
  totalQuestions: number;
  durationMinutes: number;
  isLatest: boolean;
}

function resolveTimelinePapers(
  papers: PublishedExamSummary[]
): TimelinePaperNode[] {
  const byYear = new Map<number, PublishedExamSummary>();
  for (const paper of papers) {
    if (!byYear.has(paper.exam_year)) {
      byYear.set(paper.exam_year, paper);
    }
  }

  return GROUP_C_SPOTLIGHT_CONFIG.officialYears.map((year) => {
    const match = byYear.get(year);
    const slug = match?.slug ?? `mpsc-group-c-prelims-${year}`;
    const examCode = match?.exam_code ?? GROUP_C_SPOTLIGHT_CONFIG.examCode;
    const stage = match?.stage ?? GROUP_C_SPOTLIGHT_CONFIG.stage;

    return {
      year,
      href: buildPaperPath(examCode, stage, year, slug),
      totalQuestions: match?.total_questions ?? 100,
      durationMinutes: match?.duration_minutes ?? 60,
      isLatest: year === GROUP_C_SPOTLIGHT_CONFIG.featuredLatestYear,
    };
  });
}

export function GroupCSpotlightSection({
  papers,
}: GroupCSpotlightSectionProps) {
  const timelinePapers = resolveTimelinePapers(papers);

  return (
    <section
      aria-labelledby="group-c-spotlight-heading"
      className="bg-blueprint-navy relative overflow-hidden border-b border-slate-800/80 py-14 text-white lg:py-16"
    >
      {/* Subtle warm ambient accent glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 82% 50%, rgba(255, 107, 0, 0.14), transparent 52%)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column: Copy & CTAs */}
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/10 px-3 py-1 text-[11px] font-extrabold tracking-wider text-orange-200 uppercase">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF6B00] opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF6B00]" />
            </span>
            TARGET EXAM: {GROUP_C_SPOTLIGHT_CONFIG.targetExamBadgeDate}
          </span>

          <h2
            id="group-c-spotlight-heading"
            className="mt-3.5 text-2xl leading-[1.15] font-black tracking-tight text-white sm:text-4xl"
          >
            6 Official Papers. Measure Your True Score.
          </h2>

          <p className="font-devanagari mt-2.5 text-sm font-medium text-slate-300 sm:text-base">
            खऱ्या MPSC प्रश्नपत्रिकांवर आपल्या तयारीचा अचूक आढावा घ्या
          </p>

          <ul className="mt-4 space-y-2 text-sm font-medium text-slate-200">
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#FF6B00]"
              />
              <span>All 6 official Group C Papers (2018–2025)</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#FF6B00]"
              />
              <span>Evaluate by subject &amp; revisit weak spots</span>
            </li>
          </ul>

          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-300">
            <Calendar
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-orange-400"
            />
            <span>
              Target Exam Date: {GROUP_C_SPOTLIGHT_CONFIG.targetExamFullDate}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <LockedLink
              href="/prep"
              pendingLabel="Opening Prep..."
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e56000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
            >
              Start Group C Prep
            </LockedLink>
            <Link
              href="/prep/previous-papers"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-slate-200 transition-colors hover:text-[#FF6B00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
            >
              <span>Explore Official Papers</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Interactive 6-Paper Timeline */}
        <div className="min-w-0 lg:col-span-7">
          <div className="relative md:pb-7">
            {/* Desktop/Tablet Horizontal Connector Track + Traveling Light Pulse */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[8%] left-[8%] top-[11px] hidden h-[2px] overflow-hidden rounded-full bg-slate-700/70 md:block"
            >
              <div className="animate-timeline-beam h-full w-1/4 bg-gradient-to-r from-transparent via-[#FF6B00] to-orange-300/70" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 md:grid-cols-6 md:gap-2.5 xl:gap-3">
              {timelinePapers.map((paper, idx) => (
                <div key={paper.year} className="relative flex flex-col items-center">
                  {/* Sequential Timeline Node Dot (md+) */}
                  <div
                    aria-hidden="true"
                    className="relative z-10 mb-3 hidden h-6 items-center justify-center md:flex"
                  >
                    <span
                      className={`animate-timeline-node h-2.5 w-2.5 rounded-full border ${
                        paper.isLatest
                          ? "border-orange-300 bg-[#FF6B00]"
                          : "border-slate-400/60 bg-slate-500/70"
                      }`}
                      style={{ animationDelay: `${idx * 0.7}s` }}
                    />
                  </div>

                  <Link
                    href={paper.href}
                    aria-label={`MPSC Group C Prelims ${paper.year} official paper (${paper.totalQuestions} questions, ${paper.durationMinutes} minutes)`}
                    className={`group relative flex w-full flex-col items-center justify-center rounded-2xl border px-2 py-4 text-center backdrop-blur-md transition-all duration-200 hover:-translate-y-1.5 focus-visible:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-3 sm:py-5 ${
                      paper.isLatest
                        ? "border-orange-500/65 bg-gradient-to-b from-orange-500/15 via-slate-900/85 to-slate-900/95 shadow-[0_0_28px_-6px_rgba(255,107,0,0.45)] hover:border-orange-400 hover:shadow-[0_14px_32px_-6px_rgba(255,107,0,0.65)]"
                        : "border-white/15 bg-slate-900/75 hover:border-orange-400/90 hover:bg-slate-800/85 hover:shadow-[0_12px_28px_-8px_rgba(255,107,0,0.45)]"
                    }`}
                  >
                    {paper.isLatest && (
                      <span className="mb-1.5 rounded-full bg-orange-500/20 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-orange-300 uppercase ring-1 ring-orange-400/35">
                        Latest
                      </span>
                    )}

                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                        paper.isLatest
                          ? "border-orange-400/40 bg-orange-500/20 text-orange-300 group-hover:bg-orange-500/30"
                          : "border-white/10 bg-white/5 text-slate-300 group-hover:border-orange-400/40 group-hover:bg-orange-500/15 group-hover:text-orange-300"
                      }`}
                    >
                      <FileText aria-hidden="true" className="h-4 w-4" />
                    </div>

                    <span className="mt-2.5 text-base font-black tracking-tight text-white tabular-nums sm:text-lg">
                      {paper.year}
                    </span>

                    <span className="mt-0.5 text-[10px] font-medium text-slate-400 md:hidden">
                      {paper.totalQuestions} Qs · {paper.durationMinutes}m
                    </span>

                    {/* Hover/focus tooltip caption on md+ */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-7 left-1/2 hidden -translate-x-1/2 translate-y-1 rounded-full border border-orange-400/40 bg-slate-950/95 px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-orange-200 opacity-0 shadow-md transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none md:inline-flex"
                    >
                      {paper.totalQuestions} Qs · {paper.durationMinutes} min
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
