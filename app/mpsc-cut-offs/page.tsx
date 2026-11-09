// app/mpsc-cut-offs/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { BarChart3, ShieldCheck } from 'lucide-react';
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
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Page Header */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-6 w-6 text-brand shrink-0" strokeWidth={2.2} />
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Historical Cut-Off &amp; Vacancy Explorer
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted max-w-3xl leading-relaxed">
            Compare official category-wise qualifying marks against total declared vacancies across MPSC Rajyaseva (200M), Combined Group B Prelims (100M), and Mains Final Merit Lists (400M).
          </p>
        </div>

        <div className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 bg-card px-3.5 py-2 shadow-2xs shrink-0">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              Verified Source
            </span>
            <span className="text-xs font-bold text-ink">
              Official MPSC Result PDFs
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Client Engine */}
      <CutoffExplorerClient />

      {/* Programmatic SEO Methodology & Reference Notes */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-card p-6 shadow-2xs space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
          Understanding MPSC Cut-Off Mechanics &amp; Denominator Changes
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs text-muted leading-relaxed">
          <div className="rounded-xl bg-surface p-4 border border-slate-200/70">
            <strong className="block text-ink font-bold mb-1">
              1. Rajyaseva Prelims (Out of 200 Marks)
            </strong>
            Since the 2022 cycle, MPSC made Paper II (CSAT) qualifying in nature (33% / 66 marks minimum). The Preliminary merit cut-off is determined strictly out of the 200 marks of Paper I (General Studies).
          </div>
          <div className="rounded-xl bg-surface p-4 border border-slate-200/70">
            <strong className="block text-ink font-bold mb-1">
              2. Combined Group B &amp; C Prelims (Out of 100 Marks)
            </strong>
            The Preliminary screening paper consists of 100 objective questions for 100 marks (1 hour duration) with a 1/4th (0.25 mark) penalty for wrong answers. Separate post-wise cut-offs are declared for ASO, STI, and PSI.
          </div>
          <div className="rounded-xl bg-surface p-4 border border-slate-200/70">
            <strong className="block text-ink font-bold mb-1">
              3. Mains &amp; Final Recommendation (Out of 400 Marks)
            </strong>
            Non-interview posts like STI, ASO, Technical Assistant, and Clerk-Typist base their final recommendation merit list on the combined 400 marks of Mains Paper I (Language/General) and Paper II (Subject Specific).
          </div>
        </div>
      </section>
    </main>
  );
}