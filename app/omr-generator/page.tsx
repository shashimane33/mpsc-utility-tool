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
  ArrowUpRight
} from 'lucide-react';
import { downloadOmrPdf, OmrPresetCount } from '@/utils/omrPdfGenerator';

const PRESET_META: { count: OmrPresetCount; tag: string }[] = [
  { count: 50, tag: 'Sectional Mock' },
  { count: 80, tag: 'CSAT Paper II' },
  { count: 100, tag: 'GS / Combine' },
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
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <FileText className="h-6 w-6 text-brand shrink-0" strokeWidth={2} />
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Printable OMR Sheet Generator
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted max-w-3xl leading-relaxed">
            Generate print-ready, 300-DPI A4 OMR answer sheets with official 5×5 question block geometry and 7-digit roll number grids.
          </p>
        </div>

        <div className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 bg-card px-3.5 py-2 shadow-2xs shrink-0">
          <Printer className="h-4 w-4 text-brand" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              Print Standard
            </span>
            <span className="text-xs font-bold text-ink">True A4 • 300 DPI Vector PDF</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        
        {/* Left Column: Compact Controls */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="h-4 w-4 text-brand" />
                <h2 className="text-sm font-bold text-ink">Configuration</h2>
              </div>
              <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[10px] font-extrabold uppercase text-brand">
                Instant PDF
              </span>
            </div>

            <div className="space-y-5">
              {/* 1. Presets */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-muted mb-2">
                  1. Select Question Count
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_META.map((item) => {
                    const active = qCount === item.count;
                    return (
                      <button
                        key={item.count}
                        type="button"
                        onClick={() => setQCount(item.count)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-2.5 transition-all ${
                          active
                            ? 'border-brand bg-brand/5 text-brand shadow-2xs ring-1 ring-brand'
                            : 'border-slate-200 bg-surface text-ink hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xl font-black leading-none">{item.count}</span>
                        <span className="mt-1 text-[9px] font-bold uppercase tracking-wider opacity-80">
                          Questions
                        </span>
                        <span className="mt-1 rounded bg-white/80 px-1.5 py-0.5 text-[8.5px] font-semibold text-muted border border-slate-200/60 text-center leading-tight">
                          {item.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Optional Pre-Fill Data */}
              <div className="rounded-xl border border-slate-200 bg-surface/50 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink">
                    2. Pre-Fill Details
                  </label>
                  <span className="text-[10px] font-semibold text-muted">(Optional)</span>
                </div>
                
                <div>
                  <input
                    type="text"
                    maxLength={35}
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Candidate Name (e.g., Ramesh Jadhav)"
                    className="w-full rounded-lg border border-slate-200 bg-card px-3 py-2.5 text-xs font-bold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    maxLength={42}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Test / Subject (e.g., Rajyaseva Mock #4)"
                    className="w-full rounded-lg border border-slate-200 bg-card px-3 py-2.5 text-xs font-bold text-ink placeholder:font-medium placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
              </div>

              {/* 3. Included Specs */}
              <div className="space-y-1.5 px-1">
                <ul className="space-y-1.5 text-xs font-semibold text-muted">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>7-Digit Roll No. &amp; Booklet Grid</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Official 5-Question Box Geometry</span>
                  </li>
                </ul>
              </div>

              {/* 4. Download */}
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGenerating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-brand/90 disabled:opacity-60 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building 300-DPI PDF...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download {qCount}-Q OMR (PDF)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Desktop Only: High-Converting App Promo Card */}
          <div className="hidden lg:block rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg relative overflow-hidden mt-4">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-brand/20 blur-2xl" />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-brand/10 border border-brand/20 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand mb-3">
                <Crop className="h-3 w-3" />
                MPSC Portal Utility
              </span>
              <h3 className="text-base font-extrabold text-white leading-tight mb-2">
                Failing Profile Uploads?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Resize your passport photo and signature to exact mpsconline.gov.in dimensions (20-50KB) directly in your browser.
              </p>
              <Link
                href="/photo-resizer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20 border border-white/10"
              >
                Launch Resizer
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Contained SaaS Document Viewer */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-800 shadow-md">
            {/* Toolbar */}
            <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-4 py-2.5 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand" />
                <span className="text-xs font-bold tracking-wide">
                  A4 Print Preview
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-800 p-1 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setZoomMode('fit')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    zoomMode === 'fit' ? 'bg-brand text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ZoomOut className="h-3 w-3" />
                  Fit Page
                </button>
                <button
                  type="button"
                  onClick={() => setZoomMode('actual')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    zoomMode === 'actual' ? 'bg-brand text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ZoomIn className="h-3 w-3" />
                  100% Zoom
                </button>
              </div>
            </div>

            {/* Bounded Preview Area (Fixed: text-center + inline-block prevents clipping on left side) */}
            <div className="overflow-auto bg-slate-800/90 p-4 sm:p-6 h-[580px] text-center whitespace-nowrap">
              <div
                className={`inline-block text-left align-top transition-all duration-200 ${
                  zoomMode === 'fit' 
                    ? 'w-[317px] h-[449px] sm:w-[386px] sm:h-[546px]' // Mobile uses 0.4 scale, Desktop 0.486
                    : 'w-[794px] h-[1123px]'
                }`}
              >
                <div
                  className={`origin-top-left bg-white shadow-2xl ${
                    zoomMode === 'fit' 
                      ? 'scale-[0.4] sm:scale-[0.486]' 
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

          {/* Mobile Only: App Promo Card rendered BELOW the preview so it doesn't interrupt flow */}
          <div className="block lg:hidden rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg relative overflow-hidden mt-6">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-brand/20 blur-2xl" />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-brand/10 border border-brand/20 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand mb-3">
                <Crop className="h-3 w-3" />
                MPSC Portal Utility
              </span>
              <h3 className="text-base font-extrabold text-white leading-tight mb-2">
                Failing Profile Uploads?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Resize your passport photo and signature to exact mpsconline.gov.in dimensions (20-50KB) directly in your browser.
              </p>
              <Link
                href="/photo-resizer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/20 border border-white/10"
              >
                Launch Resizer
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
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