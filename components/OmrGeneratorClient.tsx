// components/OmrGeneratorClient.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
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
  Crop,
  BarChart3,
  BookMarked,
  CalendarCheck,
  ArrowUpRight,
  Compass,
  ChevronRight,
} from 'lucide-react';
import { downloadOmrPdf, OmrPresetCount } from '@/utils/omrPdfGenerator';

const PRESET_META: { count: OmrPresetCount; tag: string; marathiTag: string }[] = [
  { count: 50, tag: 'Sectional Mock', marathiTag: 'विषयनिहाय टेस्ट' },
  { count: 80, tag: 'CSAT Paper II', marathiTag: 'राज्यसेवा CSAT' },
  { count: 100, tag: 'GS / Combine', marathiTag: 'संपूर्ण पेपर' },
];

export default function OmrGeneratorClient() {
  const [qCount, setQCount] = useState<OmrPresetCount>(100);
  const [candidateName, setCandidateName] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [fitScale, setFitScale] = useState<number>(0.48);

  const previewWrapperRef = useRef<HTMLDivElement>(null);

  // Dynamically compute exact scale so the 794px A4 sheet fits any 320px+ viewport without clipping
  useEffect(() => {
    const el = previewWrapperRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth - 24; // 12px padding on each side
      if (availableWidth > 0) {
        const calculated = Math.min(0.62, Math.max(0.31, Number((availableWidth / 794).toFixed(3))));
        setFitScale(calculated);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleDownloadPdf = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      await downloadOmrPdf({ questions: qCount, customTitle, candidateName });
    } finally {
      setIsGenerating(false);
    }
  };

  const activeScale = zoomMode === 'fit' ? fitScale : 1;
  const scaledWidth = Math.round(794 * activeScale);
  const scaledHeight = Math.round(1123 * activeScale);

  return (
    <div className="space-y-8">
      {/* ── 0. FIRST-GLANCE ORIENTATION STRIP ── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3.5 text-white shadow-xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-white mt-0.5 sm:mt-0">
            <Compass className="h-4 w-4" />
          </span>
          <p className="text-xs sm:text-sm font-medium text-slate-200 leading-relaxed">
            <strong className="font-extrabold text-white">सराव OMR शीट जनरेटर:</strong> प्रश्न संख्या निवडा, तुमचे नाव व टेस्टचे नाव टाका आणि स्थानिक झेरॉक्स दुकानात प्रिंट करण्यासाठी तयार A4 PDF डाउनलोड करा.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 border border-slate-700">
            1. 50 / 80 / 100 प्रश्न निवडा
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 border border-slate-700">
            2. नाव भरा (ऐच्छिक)
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
          <span className="rounded-lg bg-brand/20 text-brand px-2.5 py-1 border border-brand/30 font-extrabold">
            3. A4 PDF डाउनलोड करा
          </span>
        </div>
      </div>

      {/* ── 1. WORKSPACE: LEFT CONFIGURATION + RIGHT A4 PREVIEW ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Standardized p-5 sm:p-6 Controls */}
        <div className="lg:col-span-4 space-y-6 min-w-0">
          <section
            aria-label="OMR Sheet Configuration"
            className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 mb-5">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="h-4 w-4 text-ink shrink-0" />
                <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-ink">
                  OMR शीट सेटअप (Configuration)
                </h2>
              </div>
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                A4 Print Ready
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
                        disabled={isGenerating}
                        onClick={() => setQCount(item.count)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-3 transition-all cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'border-brand bg-brand/5 text-brand shadow-2xs ring-1 ring-brand'
                            : 'border-slate-200 bg-surface text-ink hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xl font-black leading-none">{item.count}</span>
                        <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider">
                          प्रश्न
                        </span>
                        <span className="mt-1.5 rounded bg-card px-1.5 py-0.5 text-[9px] font-bold text-muted border border-slate-200 text-center leading-tight truncate max-w-full">
                          {item.marathiTag}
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
                    2. विद्यार्थ्याचे नाव व विषय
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
                    disabled={isGenerating}
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Candidate Name (e.g., Ramesh Jadhav)"
                    className="w-full rounded-xl border border-slate-300 bg-card px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink placeholder:font-medium placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60"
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
                    disabled={isGenerating}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Test / Subject (e.g., Rajyaseva GS Mock #4)"
                    className="w-full rounded-xl border border-slate-300 bg-card px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink placeholder:font-medium placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* 3. Included Official Features */}
              <ul className="space-y-2 text-xs font-bold text-muted px-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>७-अंकी बैठक क्रमांक (Roll No.) व संच (A/B/C/D)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>आयोगाच्या ५-प्रश्नांच्या चौकटीनुसार अचूक रचना</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>तळाशी एकूण बरोबर/चूक व अंतिम गुण मोजण्याची जागा</span>
                </li>
              </ul>

              {/* 4. Primary Action Button with Loading Micro-Interaction */}
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGenerating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>A4 OMR PDF तयार होत आहे...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 shrink-0" />
                    <span>{qCount}-प्रश्नांची OMR शीट डाउनलोड करा (PDF)</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Desktop Contextual Portal Card */}
          <div className="hidden lg:block rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-surface border border-slate-200 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ink mb-3">
              <Crop className="h-3.5 w-3.5 text-brand" />
              mpsconline.gov.in टूल
            </span>
            <h3 className="text-base font-extrabold text-ink leading-snug">
              MPSC अर्जासाठी फोटो आणि सही रिसाईझ करायची आहे?
            </h3>
            <p className="mt-1.5 text-xs font-medium text-muted leading-relaxed mb-4">
              आयोगाच्या पोर्टलसाठी २० ते ५० KB फोटो आणि १० ते २० KB स्वाक्षरी १ क्लिकमध्ये तयार करा.
            </p>
            <Link
              href="/photo-resizer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-4 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-slate-100"
            >
              फोटो व स्वाक्षरी रिसायझर उघडा
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Column: Contained SaaS Document Viewer (100% 320px Safe) */}
        <div className="lg:col-span-8 min-w-0">
          <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-900 shadow-md">
            {/* Viewer Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-3 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-4 w-4 text-brand shrink-0" />
                <span className="text-xs font-extrabold tracking-wide truncate">
                  A4 प्रिंट प्रिव्ह्यू ({qCount} Questions Sheet)
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800 shrink-0">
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
                  100% Zoom
                </button>
              </div>
            </div>

            {/* Dynamic Viewport-Aware Preview Area */}
            <div
              ref={previewWrapperRef}
              className="overflow-auto bg-slate-800/95 p-3 sm:p-6 h-[460px] sm:h-[690px] flex justify-center items-start"
            >
              <div
                style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
                className="relative shrink-0 transition-all duration-150"
              >
                <div
                  style={{
                    width: '794px',
                    height: '1123px',
                    transform: `scale(${activeScale})`,
                    transformOrigin: 'top left',
                  }}
                  className="bg-white shadow-2xl"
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

      {/* ── 2. INESCAPABLE SEO INTERNAL LINK MESH ── */}
      <section
        aria-label="Related MPSC Preparation Utilities"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <Link
          href="/mpsc-cut-offs"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <BarChart3 className="h-3.5 w-3.5 text-brand" />
                Cut-Off Explorer
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              मागील ४ वर्षांचा MPSC कट-ऑफ आणि जागांचा ट्रेंड
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              OMR वर सोडवलेल्या टेस्टचे गुण आयोगाच्या अधिकृत प्रवर्गनिहाय कट-ऑफशी तपासून पहा.
            </p>
          </div>
        </Link>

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
              MPSC टॉपर्सची प्रमाणित मराठी पुस्तकांची यादी
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              राज्यसेवा आणि कम्बाईन परीक्षेसाठी १००% अधिकार्‍यांनी वापरलेली मूळ संदर्भ पुस्तके.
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
              MPSC वयोमर्यादा व पात्रता कॅल्क्युलेटर
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              तुमच्या प्रवर्गानुसार राज्यसेवा, PSI, STI आणि गट-क पदांसाठी कमाल वयोमर्यादा तपासा.
            </p>
          </div>
        </Link>
      </section>
    </div>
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
        <span className="text-[105px] font-black tracking-tighter text-brand leading-none">
          MPSC.ai
        </span>
        <span className="text-[105px] font-black tracking-tighter text-brand leading-none mt-28">
          MPSC.ai
        </span>
        <span className="text-[105px] font-black tracking-tighter text-brand leading-none mt-28">
          MPSC.ai
        </span>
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
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-brand text-[6px]">
                    ✓
                  </span>
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-brand text-[6px]">
                    ✕
                  </span>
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
                            <span
                              key={n}
                              className="w-[16px] text-center text-[7.5px] font-black text-brand"
                            >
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
            <span className="text-[9px] font-black uppercase tracking-wider text-brand">
              Final Score:
            </span>
            <div className="h-[28px] w-[64px] rounded-[2px] border-[1.5px] border-brand bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}