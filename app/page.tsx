// app/page.tsx
import React from 'react';
import Link from 'next/link';
import {
  Crop,
  FileText,
  Keyboard,
  BarChart3,
  BookMarked,
  Calculator,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Landmark,
} from 'lucide-react';
import { PrepSpotlightBanner } from '@/features/prep/components/PrepSpotlightBanner';

interface UtilityToolCard {
  slug: string;
  badge: string;
  title: string;
  marathiSubtitle: string;
  description: string;
  specs: string[];
  ctaText: string;
  icon: React.ElementType;
  category: 'application' | 'intelligence';
}

const ALL_UTILITIES: UtilityToolCard[] = [
  {
    slug: '/photo-resizer',
    badge: 'MPSCONLINE.GOV.IN READY',
    title: 'Photo & Signature Resizer',
    marathiSubtitle: 'फोटो आणि स्वाक्षरी रिसायझर',
    description:
      'Auto-crop and compress your passport photo and signature to pass strict MPSC & UPSC portal validation on the very first attempt.',
    specs: ['Exact 3.5 × 4.5 cm', '20–50 KB Output', '100% Local Browser JPEG'],
    ctaText: 'Resize Photo & Sign',
    icon: Crop,
    category: 'application',
  },
  {
    slug: '/omr-generator',
    badge: 'OFFLINE MOCKS • 300 DPI',
    title: 'Printable A4 OMR Generator',
    marathiSubtitle: 'सरावासाठी प्रिंट-रेडी A4 OMR शीट',
    description:
      'Download crisp vector PDF answer sheets structured with official MPSC 5-question block geometry and 7-digit roll number grids.',
    specs: ['50, 80, 100 Questions', '1/4th (25%) Negative Ratio', 'A4 Print Ready'],
    ctaText: 'Download OMR PDF',
    icon: FileText,
    category: 'application',
  },
  {
    slug: '/typing-simulator',
    badge: 'GROUP C SKILL TEST',
    title: 'Remington Typing Simulator',
    marathiSubtitle: 'रेमिंग्टन मराठी व इंग्रजी टायपिंग चाचणी',
    description:
      'Practice Group C Clerk-Typist and Tax Assistant passages using our Remington Unicode engine with real-time Velanti and 7% error tracking.',
    specs: ['Marathi 30 WPM', 'English 40 WPM', 'Strict 7% Error Rule'],
    ctaText: 'Launch Typing Test',
    icon: Keyboard,
    category: 'application',
  },
  {
    slug: '/mpsc-cut-offs',
    badge: '2021–2026 OFFICIAL DATA',
    title: 'Historical Cut-Off & Vacancy Explorer',
    marathiSubtitle: 'मागील ४ वर्षांचा अधिकृत कट-ऑफ आणि जागा',
    description:
      'Compare official category-wise qualifying marks paired directly with declared post vacancies across Rajyaseva, PSI, STI, ASO, and Group C.',
    specs: ['Open, OBC, EWS, SEBC, SC/ST', 'Female & Sports Quotas', 'Prelims & Mains'],
    ctaText: 'Explore Cut-Off Trends',
    icon: BarChart3,
    category: 'intelligence',
  },
  {
    slug: '/mpsc-booklist',
    badge: 'TOPPER VERIFIED EDITIONS',
    title: 'Standard MPSC Marathi Booklist',
    marathiSubtitle: 'अधिकारी झालेले विद्यार्थी वाचतात ती प्रमाणित पुस्तके',
    description:
      'Stop hoarding random PDFs. Filter the exact Marathi & English reference books recommended by rankers for Prelims and Mains.',
    specs: ['Rajyaseva & Combined', 'Subject-Wise Filter', 'Latest Editions'],
    ctaText: 'View Standard Booklist',
    icon: BookMarked,
    category: 'intelligence',
  },
  {
    slug: '/eligibility-calculator',
    badge: 'LATEST MPSC GR RULES',
    title: 'Multi-Exam Age & Eligibility Engine',
    marathiSubtitle: 'वय आणि प्रयत्नांची पात्रता तपासा',
    description:
      'Enter your birth date and reservation category once to verify your exact age window and attempt limits across 7 MPSC state cadres.',
    specs: ['38 / 43 Yr Age Limits', 'Domicile & Sports Rules', '7 Cadres Checked'],
    ctaText: 'Check My Eligibility',
    icon: Calculator,
    category: 'intelligence',
  },
];

export default function HomePage() {
  const appUtilities = ALL_UTILITIES.filter((t) => t.category === 'application');
  const dataHubs = ALL_UTILITIES.filter((t) => t.category === 'intelligence');

  return (
    <main className="min-h-screen bg-slate-50/60">
      {/* Institutional Hero Section with Subtle Architectural Grid Backdrop */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(#0f172a 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[280px] bg-gradient-to-b from-amber-500/10 via-orange-500/5 to-transparent blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50/90 px-3.5 py-1.5 text-xs font-extrabold text-amber-900 shadow-2xs mb-6">
            <Landmark className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>Built Exclusively for Maharashtra Public Service Commission Aspirants</span>
          </div>

          <h1 className="mx-auto max-w-4xl text-3xl sm:text-5xl lg:text-[54px] font-black tracking-tight text-slate-950 leading-[1.12]">
            Precision utility tools for your{' '}
            <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 bg-clip-text text-transparent">
              MPSC application &amp; skill tests.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            Stop struggling with MahaOnline photo upload rejections, broken Marathi Remington keyboards, and scattered cut-off PDFs. Every utility tool runs 100% free and directly inside your browser.
          </p>

          {/* Verified Commission Nomenclature Pills */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-xs font-bold text-slate-800">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 border border-slate-200/80">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              Rajyaseva, Combined Group B &amp; Group C Compliant
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 border border-slate-200/80">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              Utilities Run 100% in Browser
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 border border-slate-200/80">
              <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
              No Sign-Up for Utilities • Zero Watermarks
            </span>
          </div>
        </div>
      </section>

      <div className="pt-8">
        <PrepSpotlightBanner />
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-2 pb-12 sm:px-6 lg:px-8 space-y-14">
        {/* Section 1: Application & Skill Test Utilities */}
        <section aria-labelledby="application-tools-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 border-b border-slate-200 pb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700">
                अर्ज आणि कौशल्य सराव साधने
              </span>
              <h2 id="application-tools-heading" className="text-xl sm:text-2xl font-black text-slate-950 mt-0.5">
                Essential Application &amp; Practice Utilities
              </h2>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-0.5">
                Client-side processors calibrated to official mpsconline.gov.in specifications.
              </p>
            </div>
            <span className="self-start sm:self-auto inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
              100% Client-Side • Instant Execution
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {appUtilities.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.slug}
                  href={tool.slug}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:shadow-xl hover:border-amber-500/60 transition-all duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 border border-amber-200/80 text-amber-700 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                        <Icon className="h-6 w-6" strokeWidth={2.2} />
                      </div>
                      <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                        {tool.badge}
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-slate-950 group-hover:text-amber-700 transition-colors">
                      {tool.title}
                    </h3>
                    <p className="text-xs font-bold text-amber-800 font-devanagari mt-0.5">
                      {tool.marathiSubtitle}
                    </p>

                    <p className="mt-3 text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                      {tool.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {tool.specs.map((spec) => (
                        <span
                          key={spec}
                          className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-800"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <span className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-xs sm:text-sm font-extrabold text-white group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                      <span>{tool.ctaText}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section 2: Verified Exam Data & Reference Hubs */}
        <section aria-labelledby="data-hubs-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 border-b border-slate-200 pb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-700">
                अधिकृत कट-ऑफ, प्रमाणित पुस्तके आणि पात्रता
              </span>
              <h2 id="data-hubs-heading" className="text-xl sm:text-2xl font-black text-slate-950 mt-0.5">
                Verified Exam Cut-Offs, Booklist &amp; Eligibility
              </h2>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-0.5">
                Structured from official MPSC result PDFs, Government Resolutions (GR), and topper booklists.
              </p>
            </div>
            <span className="self-start sm:self-auto inline-flex items-center rounded-md bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-800">
              Updated for 2026–27 Cycle
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dataHubs.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.slug}
                  href={tool.slug}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:shadow-xl hover:border-indigo-500/60 transition-all duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <Icon className="h-6 w-6" strokeWidth={2.2} />
                      </div>
                      <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                        {tool.badge}
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-slate-950 group-hover:text-indigo-700 transition-colors">
                      {tool.title}
                    </h3>
                    <p className="text-xs font-bold text-indigo-800 font-devanagari mt-0.5">
                      {tool.marathiSubtitle}
                    </p>

                    <p className="mt-3 text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                      {tool.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {tool.specs.map((spec) => (
                        <span
                          key={spec}
                          className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-800"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <span className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-xs sm:text-sm font-extrabold text-white group-hover:bg-indigo-600 transition-colors">
                      <span>{tool.ctaText}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}