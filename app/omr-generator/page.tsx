// app/omr-generator/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { FileText, Printer } from 'lucide-react';
import OmrGenerator from '@/components/OmrGenerator';
import ToolLinkMesh from '@/components/ToolLinkMesh';
import AdSpace from '@/components/AdSpace';

export const metadata: Metadata = {
  title: 'MPSC OMR Sheet PDF Generator — Printable 50, 80 & 100 Question A4 Sheets',
  description:
    'Generate and download official-pattern MPSC practice OMR answer sheets in crisp 300-DPI vector A4 PDF format with 7-digit roll grids and negative marking evaluation blocks.',
  alternates: {
    canonical: 'https://mpsc.ai/omr-generator',
  },
};

export default function OmrGeneratorPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'MPSC Printable A4 OMR Answer Sheet Generator',
    description:
      'Generate custom 50, 80, and 100 question A4 OMR sheets structured for MPSC Rajyaseva and Combined exams.',
    url: 'https://mpsc.ai/omr-generator',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-amber-600 shadow-2xs mt-0.5">
            <FileText className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 font-devanagari">
              MPSC Printable OMR Answer Sheet Generator (सराव OMR शीट)
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-600 max-w-3xl leading-relaxed">
              Generate clean A4 practice OMR sheets with official 5-question block geometry, 7-digit roll number grids, and evaluation footers—ready for any local print shop.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs shrink-0">
          <Printer className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Print Standard
            </span>
            <span className="text-xs font-extrabold text-slate-900">
              Standard A4 • Crisp Vector PDF
            </span>
          </div>
        </div>
      </header>

      <OmrGenerator />
      <ToolLinkMesh currentPath="/omr-generator" />
      <AdSpace />
    </main>
  );
}