import Link from "next/link";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  getHeroPreviewQuestions,
  type HeroPreviewQuestion,
} from "@/features/prep/repositories/heroPreviewRepository";
import { HeroMiniQuiz } from "@/features/home/HeroMiniQuiz";
import { ShowcaseCards } from "@/features/home/ShowcaseCards";
import { UtilitiesMarquee } from "@/features/home/UtilitiesMarquee";

export const revalidate = 3600;

const PROOF_METRICS = [
  { label: "Verified Official Keys", dotClass: "bg-emerald-500" },
  { label: "Marathi & English", dotClass: "bg-[#FF6B00]" },
  { label: "100% Browser-Local Utilities", dotClass: "bg-indigo-500" },
  { label: "Account-Synced Progress", dotClass: "bg-amber-500" },
] as const;

export default async function HomePage() {
  const db = await getPrepDb();
  let previewQuestions: HeroPreviewQuestion[] = [];
  if (db) {
    try {
      previewQuestions = await getHeroPreviewQuestions(db);
    } catch {
      // Unmigrated local Wrangler D1 during CI build
      previewQuestions = [];
    }
  }

  return (
    <div className="min-h-screen">
      {/* Section 1: Kinetic Study Studio Split Hero + 5-Q Interactive PYQ Card */}
      <section className="bg-blueprint-light relative overflow-hidden border-b border-slate-200">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 75% 40%, rgba(255, 107, 0, 0.12), transparent 55%)",
          }}
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-7 px-4 pt-6 pb-10 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-8 lg:pb-12">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50/90 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-900 uppercase">
              VERIFIED OFFICIAL PYQS • MARATHI &amp; ENGLISH
            </span>

            <h1 className="mt-3.5 text-4xl leading-[1.1] font-black tracking-tight text-slate-900 sm:text-5xl">
              Practice Like Exam Day. Every Single Day.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed font-medium text-slate-700 sm:text-base">
              Solve verified MPSC previous year papers with official negative
              marking, subject analytics, and a Mistake Notebook—plus
              browser-local exam utilities.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/prep/sample"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e56000]"
              >
                Start 15-Min Free Mock
              </Link>
              <Link
                href="/prep"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-slate-900 bg-white px-5 py-2.5 text-sm font-extrabold text-slate-900 transition-colors hover:bg-slate-900 hover:text-white"
              >
                Explore Official Papers
              </Link>
            </div>

            <p className="mt-4 text-xs font-semibold text-slate-600">
              ✓ Free 25-Q guest mock &nbsp;•&nbsp; ✓ Verified MPSC final answer
              keys &nbsp;•&nbsp; ✓ Browser-local upload tools
            </p>
          </div>

          {/* Right Column: Interactive 5-Q Card */}
          <div className="min-w-0 lg:col-span-6">
            <HeroMiniQuiz questions={previewQuestions} />
          </div>
        </div>

        {/* Proof & Scale Strip */}
        <div
          aria-label="Platform highlights"
          className="relative border-t border-slate-200/80 bg-white/80 backdrop-blur-xs"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 lg:justify-between lg:px-8">
            {PROOF_METRICS.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${item.dotClass}`}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Deep Obsidian Showcase Band */}
      <section
        aria-labelledby="obsidian-showcase-heading"
        className="bg-blueprint-dark py-14 text-white lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="obsidian-showcase-heading"
              className="text-2xl font-black tracking-tight text-white sm:text-4xl"
            >
              Everything You Need to Crack MPSC
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              A focused exam simulator, targeted custom drills, and automatic
              mistake tracking—built strictly around official MPSC papers.
            </p>
          </div>

          <ShowcaseCards />
        </div>
      </section>

      {/* Section 3: Free MPSC Utilities Infinite Sliding Train */}
      <UtilitiesMarquee />
    </div>
  );
}
