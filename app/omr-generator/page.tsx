// app/omr-generator/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Download,
  FileText,
  LayoutTemplate,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  Loader2,
  Sparkles,
  Printer,
  Crop,
  BarChart3,
  BookMarked,
  ArrowUpRight,
} from 'lucide-react';
import { downloadOmrPdf, OmrPresetCount } from '@/utils/omrPdfGenerator';

const PRESET_META: { count: OmrPresetCount; tag: string; desc: string }[] = [
  { count: 50, tag: 'Sectional Mock', desc: 'Subject Test' },
  { count: 80, tag: 'CSAT Paper II', desc: 'Rajyaseva' },
  { count: 100, tag: 'GS / Combine', desc: 'Full Length' },
];

export default function OmrGeneratorPage() {
  const [qCount, setQCount] = useState<OmrPresetCount>(100);
  const [candidateName, setCandidateName] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      await downloadOmrPdf({ questions: qCount, customTitle, candidateName });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Standardized Enterprise Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-brand shadow-2xs mt-0.5">
            <FileText className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Printable OMR Answer Sheet Generator (सराव OMR शीट)
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-3xl leading-relaxed">
              Generate clean A4 practice OMR sheets with official 5-question block geometry, 7-digit roll number grids, and evaluation footers—ready for any local print shop.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-card px-4 py-2.5 shadow-2xs shrink-0">
          <Printer className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              Print Standard
            </span>
            <span className="text-xs font-extrabold text-ink">
              Standard A4 • Crisp Vector PDF
            </span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Standardized p-5 sm:p-6 Controls */}
        <div className="lg:col-span-4 space-y-6">
          <section
            aria-label="OMR Sheet Configuration"
            className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 mb-5">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="h-4 w-4 text-ink" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  Sheet Setup (पॅटर्न निवडा)
                </h2>
              </div>
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                Instant PDF
              </span>
            </div>

            <div className="space-y-5">
              {/* 1. Presets */}
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-muted mb-2.5">
                  1. प्रश्न संख्या निवडा (Question Count)
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {PRESET_META.map((item) => {
                    const active = qCount === item.count;
                    return (
                      <button
                        key={item.count}
                        type="button"
                        onClick={() => setQCount(item.count)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-3 transition-all cursor-pointer ${
                          active
                            ? 'border-brand bg-brand/5 text-brand shadow-2xs ring-1 ring-brand'
                            : 'border-slate-200 bg-surface text-ink hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xl font-black leading-none">{item.count}</span>
                        <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider">
                          Questions
                        </span>
                        <span className="mt-1.5 rounded bg-card px-1.5 py-0.5 text-[9px] font-bold text-muted border border-slate-200 text-center leading-tight">
                          {item.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Optional Pre-Fill Data */}
              <div className="rounded-xl border border-slate-200 bg-surface p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-ink">
                    2. नाव व टेस्टचे नाव (Pre-Fill)
                  </label>
                  <span className="text-[11px] font-bold text-muted">ऐच्छिक (Optional)</span>
                </div>

                <div>
                  <label htmlFor="omr-candidate-name" className="sr-only">
                    Candidate Name
                  </label>
                  <input
                    id="omr-candidate-name"
                    type="text"
                    maxLength={35}
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Candidate Name (e.g., Ramesh Jadhav)"
                    className="w-full rounded-xl border border-slate-300 bg-card px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink placeholder:font-medium placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
                <div>
                  <label htmlFor="omr-custom-title" className="sr-only">
                    Test or Subject Name
                  </label>
                  <input
                    id="omr-custom-title"
                    type="text"
                    maxLength={42}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Test / Subject (e.g., Rajyaseva GS Mock #4)"
                    className="w-full rounded-xl border border-slate-300 bg-card px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink placeholder:font-medium placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              {/* 3. Included Specs */}
              <ul className="space-y-2 text-xs font-bold text-muted px-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>7-Digit Roll Number &amp; Booklet Series Grid</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Official 5-Question Block Matrix &amp; Score Footer</span>
                </li>
              </ul>

              {/* 4. Primary Action Button */}
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGenerating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-brand/90 disabled:opacity-60 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Preparing Print-Ready PDF...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download {qCount}-Question OMR (PDF)
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Desktop Contextual Utility Card */}
          <div className="hidden lg:block rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ink mb-3">
              <Crop className="h-3.5 w-3.5 text-brand" />
              mpsconline.gov.in Utility
            </span>
            <h3 className="text-base font-extrabold text-ink leading-snug">
              Filling Your Exam Form?
            </h3>
            <p className="mt-1.5 text-xs font-medium text-muted leading-relaxed mb-4">
              Resize your passport photo (20–50 KB) and signature (10–20 KB) to exact MPSC portal specifications in 1 click.
            </p>
            <Link
              href="/photo-resizer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-4 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-slate-100"
            >
              Open Photo &amp; Sign Resizer
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Column: Contained SaaS Document Viewer */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-900 shadow-md">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand shrink-0" />
                <span className="text-xs font-extrabold tracking-wide">
                  Live A4 Sheet Preview ({qCount} Questions)
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setZoomMode('fit')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    zoomMode === 'fit' ? 'bg-brand text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ZoomOut className="h-3 w-3" />
                  Fit Screen
                </button>
                <button
                  type="button"
                  onClick={() => setZoomMode('actual')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    zoomMode === 'actual' ? 'bg-brand text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ZoomIn className="h-3 w-3" />
                  100% Size
                </button>
              </div>
            </div>

            {/* Bounded Preview Area — Responsive Scale for 320px+ Mobile Viewports */}
            <div className="overflow-auto bg-slate-800/95 p-3 sm:p-6 h-[520px] sm:h-[600px] text-center whitespace-nowrap">
              <div
                className={`inline-block text-left align-top transition-all duration-200 ${
                  zoomMode === 'fit'
                    ? 'w-[278px] h-[393px] sm:w-[386px] sm:h-[546px]'
                    : 'w-[794px] h-[1123px]'
                }`}
              >
                <div
                  className={`origin-top-left bg-white shadow-2xl ${
                    zoomMode === 'fit'
                      ? 'scale-[0.35] sm:scale-[0.486]'
                      : 'scale-100'
                  }`}
                  style={{ width: '794px', height: '1123px' }}
                >
                  <OmrSheetPreview
                    questions={qCount}
                    customTitle={customTitle}
                    candidateName={candidateName}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom SEO Cross-Link Mesh */}
      <section
        aria-label="Related MPSC Utilities"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <Link
          href="/mpsc-cut-offs"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                Benchmark Your Mock Score
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-ink mt-0.5">
                MPSC Historical Cut-Off &amp; Vacancy Explorer
              </h2>
              <p className="text-xs font-medium text-muted mt-1">
                Compare your practice OMR score against official 2021–2026 Rajyaseva &amp; Combine cut-offs.
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-5 w-5 text-muted shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
        </Link>

        <Link
          href="/mpsc-booklist"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand">
              <BookMarked className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                100% Marathi Reference List
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-ink mt-0.5">
                MPSC Toppers Standard Booklist (मराठी पुस्तकांची यादी)
              </h2>
              <p className="text-xs font-medium text-muted mt-1">
                Revise weak subjects from the exact Marathi books recommended by selected officers.
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-5 w-5 text-muted shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
        </Link>
      </section>
    </main>
  );
}

/* ============================================================================
   EXACT PIXEL-LOCKED A4 PREVIEW COMPONENT (794px × 1123px)
   ============================================================================ */
function OmrSheetPreview({
  questions,
  customTitle,
  candidateName,
}: {
  questions: OmrPresetCount;
  customTitle: string;
  candidateName: string;
}) {
  const cols = 4;
  const totalBlocks = Math.ceil(questions / 5);
  const blocksPerCol = Math.ceil(totalBlocks / cols);
  const qPerCol = blocksPerCol * 5;

  const range = (start: number, end: number) =>
    Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className="relative h-[1123px] w-[794px] bg-white p-[28px] font-sans select-none overflow-hidden box-border">
      {/* Subtle Diagonal Watermark */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.045] -rotate-[38deg] z-0">
        <span className="text-[105px] font-black tracking-tighter text-brand leading-none">MPSC.ai</span>
        <span className="text-[105px] font-black tracking-tighter text-brand leading-none mt-28">MPSC.ai</span>
        <span className="text-[105px] font-black tracking-tighter text-brand leading-none mt-28">MPSC.ai</span>
      </div>

      <div className="relative z-10 flex h-full w-full flex-col border-2 border-brand">
        {/* 1. HEADER */}
        <div className="flex h-[46px] shrink-0 items-center justify-between border-b-[1.5px] border-brand bg-brand/8 px-4">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[22px] font-black tracking-tighter text-brand leading-none">
              MPSC.ai
            </span>
            <span className="text-[8px] font-extrabold uppercase tracking-widest text-brand">
              • Standard Practice OMR Answer Sheet
            </span>
          </div>
          <span className="rounded border border-brand bg-white px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-brand">
            Questions: {questions}
          </span>
        </div>

        {/* 2. CANDIDATE & TEST DETAILS */}
        <div className="flex h-[58px] shrink-0 flex-col justify-center gap-2 border-b-[1.5px] border-brand px-4">
          <div className="flex items-end gap-4">
            <div className="flex flex-1 items-end gap-1.5">
              <span className="text-[9px] font-extrabold uppercase text-brand shrink-0">
                Candidate Name:
              </span>
              <div className="relative h-4 flex-1 border-b border-dashed border-brand/40">
                {candidateName && (
                  <span className="absolute bottom-0.5 left-1 text-[11px] font-bold text-ink truncate max-w-[400px]">
                    {candidateName.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
            <div className="flex w-[210px] items-end gap-1.5">
              <span className="text-[9px] font-extrabold uppercase text-brand shrink-0">
                Exam Date:
              </span>
              <div className="h-3.5 flex-1 border-b border-dashed border-brand/40" />
            </div>
          </div>

          <div className="flex items-end gap-1.5">
            <span className="text-[9px] font-extrabold uppercase text-brand shrink-0">
              Test / Subject:
            </span>
            <div className="relative h-4 flex-1 border-b border-dashed border-brand/40">
              {customTitle && (
                <span className="absolute bottom-0.5 left-1 text-[11px] font-bold text-ink truncate max-w-[580px]">
                  {customTitle.toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3. METADATA GRIDS */}
        <div className="grid h-[202px] shrink-0 grid-cols-12 border-b-[1.5px] border-brand">
          <div className="col-span-4 flex flex-col items-center justify-between border-r-[1.5px] border-brand p-2">
            <span className="text-[8.5px] font-black uppercase tracking-wider text-brand">
              Roll Number (7 Digits)
            </span>
            <div className="flex w-full justify-between px-2">
              {[...Array(7)].map((_, colIdx) => (
                <div key={colIdx} className="flex flex-col items-center">
                  <div className="mb-1 h-[20px] w-[20px] border border-brand bg-brand/5" />
                  <div className="flex flex-col gap-[2px]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
                      <div
                        key={num}
                        className="flex h-[11.5px] w-[11.5px] items-center justify-center rounded-full border border-brand text-[6px] font-bold text-brand leading-none"
                      >
                        {num}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-5 flex flex-col border-r-[1.5px] border-brand">
            <div className="flex h-[68px] flex-col items-center justify-center border-b-[1.5px] border-brand px-3">
              <span className="mb-1 text-[8.5px] font-black uppercase tracking-wider text-brand">
                Question Booklet Number
              </span>
              <div className="flex gap-2">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-[26px] w-[24px] border border-brand bg-brand/5" />
                ))}
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2">
              <div className="flex flex-col items-center justify-between border-r-[1.5px] border-brand p-2">
                <span className="text-[8px] font-black uppercase tracking-wider text-brand">
                  Booklet Series
                </span>
                <div className="h-[28px] w-[28px] border border-brand bg-brand/5" />
                <div className="flex gap-2 pb-1">
                  {['A', 'B', 'C', 'D'].map((s) => (
                    <div
                      key={s}
                      className="flex h-[15px] w-[15px] items-center justify-center rounded-full border border-brand text-[7px] font-bold text-brand"
                    >
                      {s}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-center justify-between p-2">
                <span className="text-[8px] font-black uppercase tracking-wider text-brand">
                  Subject Code
                </span>
                <div className="flex gap-1.5">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-[24px] w-[22px] border border-brand bg-brand/5" />
                  ))}
                </div>
                <div className="w-full border border-dashed border-brand/50 py-1 text-center text-[6.5px] font-bold uppercase text-brand">
                  Candidate Sign
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-3 flex flex-col justify-between bg-brand/5 p-2.5">
            <div>
              <span className="block text-[8.5px] font-black uppercase tracking-wider text-brand mb-1">
                Instructions
              </span>
              <ul className="list-disc pl-3 text-[7.5px] font-semibold text-ink/90 space-y-1 leading-tight">
                <li>Use Black/Blue ballpoint pen.</li>
                <li>Darken circle completely.</li>
                <li>Half-filled bubbles are invalid.</li>
                <li>Do not make stray marks.</li>
              </ul>
            </div>

            <div className="border-t border-brand/30 pt-1.5">
              <div className="flex items-center justify-between text-[7px] font-black uppercase text-brand">
                <span>Correct:</span>
                <span className="inline-block h-3.5 w-3.5 rounded-full bg-brand" />
              </div>
              <div className="mt-1 flex items-center justify-between text-[7px] font-black uppercase text-brand">
                <span>Wrong:</span>
                <div className="flex gap-1">
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-brand text-[6px]">✓</span>
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-brand text-[6px]">✕</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. MAIN BUBBLE GRID */}
        <div className="h-[711px] shrink-0 bg-white px-4 py-3">
          <div className="grid h-full w-full grid-cols-4 gap-x-4">
            {[0, 1, 2, 3].map((colIdx) => (
              <div key={colIdx} className="flex flex-col gap-2.5">
                {[...Array(blocksPerCol)].map((_, blockIdx) => {
                  const startQ = colIdx * qPerCol + blockIdx * 5 + 1;
                  const endQ = Math.min(startQ + 4, questions);
                  if (startQ > questions) return null;

                  return (
                    <div
                      key={blockIdx}
                      className="flex h-[129px] flex-col justify-between rounded-[2px] border-[1.2px] border-brand bg-white overflow-hidden"
                    >
                      <div className="grid grid-cols-[26px_1fr] items-center border-b border-brand/25 bg-brand/6 px-2 py-0.5">
                        <span />
                        <div className="flex justify-between px-1.5">
                          {[1, 2, 3, 4].map((n) => (
                            <span key={n} className="w-[16px] text-center text-[7.5px] font-black text-brand">
                              {n}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-evenly px-2 py-0.5">
                        {range(startQ, endQ).map((qNum, rIdx) => (
                          <div
                            key={qNum}
                            className={`grid grid-cols-[26px_1fr] items-center ${
                              rIdx % 2 === 1 ? 'bg-brand/[0.03]' : ''
                            }`}
                          >
                            <span className="pr-1.5 text-right text-[9px] font-extrabold text-brand leading-none">
                              {qNum}
                            </span>
                            <div className="flex justify-between px-1.5">
                              {[1, 2, 3, 4].map((opt) => (
                                <span
                                  key={opt}
                                  className="flex h-[16px] w-[16px] items-center justify-center rounded-full border-[1.2px] border-brand text-[7px] font-bold text-brand leading-none"
                                >
                                  {opt}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* 5. EVALUATION FOOTER */}
        <div className="mt-auto flex h-[46px] shrink-0 items-center justify-between border-t-[1.5px] border-brand bg-brand/8 px-4">
          <div className="flex flex-1 items-center justify-between pr-6">
            <div className="flex items-end gap-1.5">
              <span className="text-[8.5px] font-black uppercase text-brand">Total Attempted:</span>
              <div className="w-14 border-b-[1.5px] border-brand/60" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="text-[8.5px] font-black uppercase text-emerald-700">Correct:</span>
              <div className="w-14 border-b-[1.5px] border-emerald-700/60" />
            </div>
            <div className="flex items-end gap-1.5">
              <span className="text-[8.5px] font-black uppercase text-red-700">Wrong:</span>
              <div className="w-14 border-b-[1.5px] border-red-700/60" />
            </div>
          </div>

          <div className="flex items-center gap-2 border-l-[1.5px] border-brand pl-4 h-full">
            <span className="text-[9px] font-black uppercase tracking-wider text-brand">Final Score:</span>
            <div className="h-[28px] w-[64px] rounded-[2px] border-[1.5px] border-brand bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}