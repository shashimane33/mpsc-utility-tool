// app/mpsc-cut-offs/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BarChart3, ShieldCheck, BookMarked, FileText, CalendarCheck, ArrowUpRight } from 'lucide-react';
import CutoffExplorerClient from '@/components/CutoffExplorerClient';

export const metadata: Metadata = {
  title: 'MPSC Cut-Off Explorer (2021–2026) | Rajyaseva, PSI, STI, ASO & Group C Trends',
  description:
    'Analyze official category-wise MPSC Prelims and Final Merit cut-off trends correlated with declared vacancies across Rajyaseva, Combined Group B (ASO, STI, PSI), and Group C exams.',
  alternates: {
    canonical: 'https://mpsc.ai/mpsc-cut-offs',
  },
  openGraph: {
    title: 'MPSC Historical Cut-Off & Vacancy Trend Explorer | MPSC.ai',
    description:
      'Compare multi-year MPSC cut-off scores against declared post vacancies for Open, OBC, EWS, SEBC, SC, ST, Female, Sports, and Divyang quotas.',
    url: 'https://mpsc.ai/mpsc-cut-offs',
    siteName: 'MPSC.ai',
    type: 'website',
  },
};

export default function CutoffsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'MPSC Historical Examination Cut-Off and Vacancy Dataset (2021-2026)',
    description:
      'Official category-wise and sub-quota cut-off marks paired with total declared vacancies for Maharashtra Public Service Commission (MPSC) Rajyaseva, Combined Group B, and Group C examinations.',
    url: 'https://mpsc.ai/mpsc-cut-offs',
    creator: {
      '@type': 'Organization',
      name: 'MPSC.ai',
      url: 'https://mpsc.ai',
    },
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Standardized Enterprise Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-brand shadow-2xs mt-0.5">
            <BarChart3 className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Historical Cut-Off &amp; Vacancy Explorer
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-3xl leading-relaxed">
              Compare official category-wise qualifying marks against total declared vacancies across MPSC Rajyaseva (200M), Combined Group B Prelims (100M), and Mains Final Merit Lists (400M).
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-card px-4 py-2.5 shadow-2xs shrink-0">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              Verified Source
            </span>
            <span className="text-xs font-extrabold text-ink">
              Official MPSC Result PDFs
            </span>
          </div>
        </div>
      </header>

      {/* Interactive Client Engine */}
      <div className="min-h-[640px]">
        <CutoffExplorerClient />
      </div>

      {/* Programmatic SEO Methodology & Reference Notes */}
      <section
        aria-labelledby="cutoff-methodology-heading"
        className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs space-y-4"
      >
        <h2
          id="cutoff-methodology-heading"
          className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-ink"
        >
          Understanding MPSC Cut-Off Mechanics &amp; Denominator Changes
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs sm:text-sm text-muted leading-relaxed">
          <div className="rounded-xl bg-surface p-5 border border-slate-200">
            <h3 className="text-ink font-extrabold mb-1.5">
              1. Rajyaseva Prelims (Out of 200 Marks)
            </h3>
            <p>
              Since the 2022 cycle, MPSC made Paper II (CSAT) qualifying in nature (33% / 66 marks minimum). The Preliminary merit cut-off is determined strictly out of the 200 marks of Paper I (General Studies).
            </p>
          </div>
          <div className="rounded-xl bg-surface p-5 border border-slate-200">
            <h3 className="text-ink font-extrabold mb-1.5">
              2. Combined Group B &amp; C Prelims (Out of 100 Marks)
            </h3>
            <p>
              The Preliminary screening paper consists of 100 objective questions for 100 marks (1 hour duration) with a 1/4th (0.25 mark) penalty for wrong answers. Separate post-wise cut-offs are declared for ASO, STI, and PSI.
            </p>
          </div>
          <div className="rounded-xl bg-surface p-5 border border-slate-200">
            <h3 className="text-ink font-extrabold mb-1.5">
              3. Mains &amp; Final Recommendation (Out of 400 Marks)
            </h3>
            <p>
              Non-interview posts like STI, ASO, Technical Assistant, and Clerk-Typist base their final recommendation merit list on the combined 400 marks of Mains Paper I (Language/General) and Paper II (Subject Specific).
            </p>
          </div>
        </div>
      </section>

      {/* Contextual SEO Internal Link Mesh */}
      <section
        aria-label="Related MPSC Preparation Utilities"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <Link
          href="/mpsc-booklist"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <BookMarked className="h-3.5 w-3.5 text-brand" />
                Toppers Booklist
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              अधिकारी झालेले विद्यार्थी वाचतात ती प्रमाणित मराठी पुस्तके
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              Subject-wise standard Marathi reference books with latest edition checks for Rajyaseva &amp; Combine.
            </p>
          </div>
        </Link>

        <Link
          href="/omr-generator"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <FileText className="h-3.5 w-3.5 text-brand" />
                Practice Utility
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              Printable A4 MPSC OMR Sheet Generator
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              Download 50, 80, or 100-question practice OMR PDFs with 7-digit roll number grids for offline mocks.
            </p>
          </div>
        </Link>

        <Link
          href="/eligibility-calculator"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <CalendarCheck className="h-3.5 w-3.5 text-brand" />
                Eligibility Engine
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              MPSC Age &amp; Attempt Limit Calculator
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              Verify your exact upper age limit and attempt cap across Open, OBC, EWS, SC/ST, and PSI cadres.
            </p>
          </div>
        </Link>
      </section>
    </main>
  );
}