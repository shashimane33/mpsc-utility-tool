// app/mpsc-cut-offs/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { UtilityPageHeader } from '@/components/UtilityPageHeader';
import CutoffExplorerClient from '@/components/CutoffExplorer';
import ToolLinkMesh from '@/components/ToolLinkMesh';
import AdSpace from '@/components/AdSpace';

export const revalidate = 86400;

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
    <div className="bg-blueprint-light min-h-screen">
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <UtilityPageHeader
          title="MPSC Historical Cut-Off & Vacancy Explorer"
          subtitle="Compare official category-wise qualifying marks against declared vacancies across Rajyaseva, Combined Group B, and Mains Merit Lists."
          badge="Verified Official Data"
          badgeVariant="verified"
        />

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

      <ToolLinkMesh currentPath="/mpsc-cut-offs" />
      <AdSpace />
      </main>
    </div>
  );
}