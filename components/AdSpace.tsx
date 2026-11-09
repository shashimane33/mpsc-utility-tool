import React from 'react';
import Link from 'next/link';
import {
  Keyboard,
  Crop,
  ArrowUpRight,
  ShieldCheck,
  BarChart3,
  BookMarked,
  FileText,
} from 'lucide-react';

interface AdSpaceProps {
  type?: 'bottom' | 'sidebar' | 'grid';
}

export function AdSpace({ type = 'bottom' }: AdSpaceProps) {
  if (type === 'sidebar') {
    return (
      <div className="w-72 space-y-4">
        {/* Primary Card: Remington Marathi Typing Simulator */}
        <div className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink">
              <Keyboard className="h-3 w-3 text-brand" />
              Group C Skill Test
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <h3 className="text-sm font-extrabold text-ink leading-snug">
            लिपिक-टंकलेखक किंवा कर सहाय्यक मुख्य परीक्षा देताय?
          </h3>
          <p className="mt-1.5 text-xs font-medium text-muted leading-relaxed">
            आयोगाच्या रेमिंग्टन मराठी (30 WPM) आणि इंग्रजी (40 WPM) टायपिंग टेस्टचा घरबसल्या अचूक सराव करा.
          </p>
          <Link
            href="/typing-simulator"
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-ink/90"
          >
            टायपिंग टेस्ट सुरू करा
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Secondary Card: Historical Cut-Off Explorer */}
        <div className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink mb-2.5">
            <BarChart3 className="h-3 w-3 text-brand" />
            2021–2026 डेटा
          </span>
          <h3 className="text-sm font-extrabold text-ink leading-snug">
            मागील ४ वर्षांचा MPSC कट-ऑफ आणि जागांचा ट्रेंड
          </h3>
          <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
            राज्यसेवा आणि कम्बाईन परीक्षेतील प्रवर्गनिहाय कट-ऑफ गुणांची तुलना पहा.
          </p>
          <Link
            href="/mpsc-cut-offs"
            className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-4 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-slate-100"
          >
            Cut-Offs पहा
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (type === 'grid') {
    return (
      <section
        aria-label="Explore More MPSC Utilities"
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
              राज्यसेवा, PSI, STI, ASO आणि गट-क पदांचे अधिकृत प्रवर्गनिहाय कट-ऑफ तपासा.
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
              अधिकारी झालेले विद्यार्थी वाचतात ती प्रमाणित मराठी पुस्तके
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              लक्ष्मीकांत, रंजन कोळंबे, किरण देसले आणि सवदी यांच्या नवीन आवृत्त्यांची यादी.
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
              सरावासाठी A4 MPSC OMR शीट डाउनलोड करा
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              ५०, ८० आणि १०० प्रश्नांच्या सरावासाठी प्रिंट-रेडी A4 OMR उत्तरपत्रिका (PDF).
            </p>
          </div>
        </Link>
      </section>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand">
            <Crop className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">
                mpsconline.gov.in टूल
              </span>
              <span className="text-[11px] font-semibold text-muted">
                • अधिकृत 20–50 KB निकष
              </span>
            </div>
            <p className="text-xs sm:text-sm font-extrabold text-ink mt-0.5">
              MPSC फॉर्म भरताना फोटो (20–50 KB) किंवा स्वाक्षरी (10–20 KB) रिसाईझ करायची आहे?
            </p>
          </div>
        </div>

        <Link
          href="/photo-resizer"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition-colors hover:bg-brand/90"
        >
          फोटो रिसायझर उघडा
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}