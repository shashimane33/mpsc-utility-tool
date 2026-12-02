import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpenCheck,
  CheckCircle2,
  Landmark,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import ToolLinkMesh from "@/components/ToolLinkMesh";

export const metadata: Metadata = {
  title:
    "About MPSC.ai — Official PYQ Practice & Utilities for Maharashtra Aspirants",
  description:
    "Learn how MPSC.ai helps MPSC Rajyaseva, Group B, and Group C aspirants with bilingual PYQ mock tests, Mistake Notebook, and on-device exam utilities.",
  alternates: { canonical: "https://mpsc.ai/about" },
};

export default function AboutPage() {
  return (
    <div className="bg-blueprint-light min-h-screen">
      <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
        {/* Consistent Kinetic Study Studio Header */}
        <header className="border-b border-slate-200/80 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 transition-colors hover:text-slate-950"
              >
                <span aria-hidden="true">←</span>
                <span>Back to Home</span>
              </Link>
              <span aria-hidden="true" className="text-slate-300">
                /
              </span>
              <span className="text-slate-900">About</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900">
              <Landmark
                className="h-3.5 w-3.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>Independent Aspirant Initiative</span>
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            About MPSC.ai
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            An independent exam-prep workspace and on-device utility suite built
            for MPSC Rajyaseva, Group B, and Group C aspirants across
            Maharashtra.
          </p>
        </header>

        {/* Two-Column Core Overview + Principles Card */}
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12">
          <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6 md:col-span-7">
            <div className="flex items-center gap-2.5">
              <BookOpenCheck
                className="h-5 w-5 shrink-0 text-[#ea580c]"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                Built for Real Exam-Day Readiness
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-slate-700">
              MPSC.ai brings together two practical pillars for Maharashtra
              civil services preparation in one clean, bilingual (मराठी &amp;
              English) workspace:
            </p>

            <ul className="space-y-3 text-sm leading-relaxed text-slate-700">
              <li className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <strong className="font-bold text-slate-900">
                  MPSC Prep (Official PYQs &amp; Mistake Notebook):
                </strong>{" "}
                Solve verified Previous Year Question Papers for Rajyaseva,
                Group B, and Group C in timed Exam Mode (+1.0 / -0.25 negative
                marking) or untimed Practice Mode. Track subject mastery, build
                Custom PYQ Practice sets, save Bookmarks, and revisit skipped or
                incorrect questions in your Mistake Notebook - or try the
                15-Minute Free Mock without signing in.
              </li>
              <li className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <strong className="font-bold text-slate-900">
                  Private On-Device Utilities:
                </strong>{" "}
                Format MahaOnline photos (20–50 KB) and signatures (10–20 KB),
                generate printable A4 OMR practice sheets, drill Remington
                Marathi &amp; English typing under MPSC skill-test rules, check
                age eligibility, and explore historical cut-offs and toppers&apos;
                Marathi booklists - without uploading personal files.
              </li>
            </ul>
          </section>

          <aside className="space-y-4 rounded-2xl border border-slate-800 bg-[#0B0F19] p-5 text-slate-200 shadow-sm sm:p-6 md:col-span-5">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <h2 className="text-base font-bold text-white">
                Platform Principles
              </h2>
            </div>

            <ul className="space-y-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  On-device privacy for Photo Resizer, OMR PDF, Typing
                  Simulator, and Age Eligibility tools with zero file uploads.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  Optional free account sync to save mock attempts, Bookmarks,
                  Subject Mastery, and Mistake Notebook history across devices.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  Bilingual Devanagari &amp; English rendering with official
                  commission scoring and cancelled-question exclusion.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  Zero distracting pop-ups during active exams or skill tests.
                </span>
              </li>
            </ul>

            <div className="flex flex-col gap-2.5 border-t border-slate-800 pt-4">
              <Link
                href="/prep"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
              >
                Explore MPSC Prep →
              </Link>
              <Link
                href="/prep/sample"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
              >
                Try 15-Min Free Mock
              </Link>
            </div>
          </aside>
        </div>

        {/* Non-Affiliation Disclaimer */}
        <section
          aria-label="Official non-affiliation disclaimer"
          className="flex items-start gap-3.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-5 sm:p-6"
        >
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
            <strong className="font-bold text-slate-950">
              Non-Affiliation Notice:
            </strong>{" "}
            MPSC.ai is an independent educational platform built for candidate
            preparation. We are <strong>not</strong> affiliated with, endorsed
            by, or connected to the{" "}
            <strong>Maharashtra Public Service Commission (MPSC)</strong>,
            MahaOnline, or the Government of Maharashtra. Always verify official
            notifications, exam dates, and final answer keys on{" "}
            <a
              href="https://mpsc.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-amber-900 underline hover:text-amber-700"
            >
              mpsc.gov.in
            </a>
            .
          </p>
        </section>

        <ToolLinkMesh currentPath="/about" />
      </main>
    </div>
  );
}
