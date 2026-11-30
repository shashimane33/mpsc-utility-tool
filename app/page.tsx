import Link from "next/link";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  getHeroPreviewQuestions,
  type HeroPreviewQuestion,
} from "@/features/prep/repositories/heroPreviewRepository";
import { HeroMiniQuiz } from "@/features/home/HeroMiniQuiz";
import { UtilitiesMarquee } from "@/features/home/UtilitiesMarquee";

export const revalidate = 3600;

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

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-20">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50/90 px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-amber-900 uppercase">
              VERIFIED OFFICIAL PYQS • MARATHI &amp; ENGLISH
            </span>

            <h1 className="mt-5 text-3xl leading-[1.1] font-black tracking-tight text-slate-900 sm:text-5xl">
              Practice Like Exam Day. Every Single Day.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed font-medium text-slate-700 sm:text-base">
              Solve verified MPSC previous year papers with official negative
              marking, subject analytics, and a Mistake Notebook—plus 100%
              browser-local exam utilities.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/prep/sample"
                className="inline-flex items-center justify-center rounded-xl bg-[#FF6B00] px-6 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e56000]"
              >
                Start 15-Min Free Mock
              </Link>
              <Link
                href="/prep"
                className="inline-flex items-center justify-center rounded-xl border-2 border-slate-900 bg-white px-6 py-3 text-sm font-extrabold text-slate-900 transition-colors hover:bg-slate-900 hover:text-white"
              >
                Explore Official Papers
              </Link>
            </div>

            <p className="mt-5 text-xs font-semibold text-slate-600">
              ✓ Free 25-Q guest mock &nbsp;•&nbsp; ✓ Verified MPSC final answer
              keys &nbsp;•&nbsp; ✓ 100% browser-local utilities
            </p>
          </div>

          {/* Right Column: Interactive 5-Q Card */}
          <div className="min-w-0 lg:col-span-6">
            <HeroMiniQuiz questions={previewQuestions} />
          </div>
        </div>
      </section>

      {/* Section 2: Deep Obsidian Showcase Band */}
      <section
        aria-labelledby="obsidian-showcase-heading"
        className="bg-blueprint-dark py-16 text-white sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="obsidian-showcase-heading"
              className="text-2xl font-black tracking-tight text-white sm:text-4xl"
            >
              Everything You Need to Crack MPSC
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              A focused exam simulator, targeted custom drills, and automatic
              mistake tracking—built strictly around official MPSC papers.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 01 Bilingual PYQ Engine */}
            <Link
              href="/prep"
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#EA580C] via-[#DC4A06] to-[#9A3412] p-6 text-white shadow-xl transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <span className="font-mono text-2xl font-black text-orange-100/90">
                  01
                </span>
                <h3 className="mt-2 text-xl font-black tracking-tight">
                  Bilingual PYQ Engine
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed font-medium text-orange-100 sm:text-sm">
                  Simulate timed Exam Mode with strict key hiding, or switch
                  instant Marathi / English in Practice Mode.
                </p>
              </div>

              <div className="mt-6 rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span>Timed Exam Mode</span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                    MR / EN
                  </span>
                </div>
                <div className="mt-2 text-center font-mono text-2xl font-black tracking-tight text-slate-950">
                  00:58:42
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Answered
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500" />
                    Marked
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    Unvisited
                  </span>
                </div>
              </div>
            </Link>

            {/* 02 Custom Practice & Analytics */}
            <Link
              href="/prep/custom-practice"
              className="group flex flex-col justify-between overflow-hidden rounded-3xl bg-[#4F46E5] p-6 text-white shadow-xl transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <span className="font-mono text-2xl font-black text-white/80">
                  02
                </span>
                <h3 className="mt-2 text-xl font-black tracking-tight">
                  Custom Practice &amp; Analytics
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed font-medium text-white/90 sm:text-sm">
                  Build balanced multi-year subject drills and spot weak topics
                  across every official paper you solve.
                </p>
              </div>

              <div className="mt-6 space-y-2.5 rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
                <div>
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Polity</span>
                    <span className="text-emerald-700">82%</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full w-[82%] rounded-full bg-emerald-500" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Geography</span>
                    <span className="text-amber-700">64%</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full w-[64%] rounded-full bg-amber-500" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>History</span>
                    <span className="text-rose-700">44% Weak</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full w-[44%] rounded-full bg-rose-500" />
                  </div>
                </div>
              </div>
            </Link>

            {/* 03 Mistake Notebook */}
            <Link
              href="/prep/mistakes"
              className="group flex flex-col justify-between overflow-hidden rounded-3xl bg-[#10B981] p-6 text-white shadow-xl transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <span className="font-mono text-2xl font-black text-white/85">
                  03
                </span>
                <h3 className="mt-2 text-xl font-black tracking-tight">
                  Mistake Notebook
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed font-medium text-white/95 sm:text-sm">
                  Every incorrect and skipped PYQ is tracked automatically so you
                  re-practice until mastered.
                </p>
              </div>

              <div className="mt-6 space-y-3 rounded-2xl bg-white p-4 text-slate-900 shadow-lg">
                <div className="flex gap-1.5 text-[11px] font-bold">
                  <span className="flex-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-white">
                    Incorrect
                  </span>
                  <span className="flex-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-center text-slate-600">
                    Unattempted
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold">
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-800">
                    Needs Practice
                  </span>
                  <span className="text-slate-400">→</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                    Improved
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3: Free MPSC Utilities Infinite Sliding Train */}
      <UtilitiesMarquee />
    </div>
  );
}
