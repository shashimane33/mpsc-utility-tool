// app/page.tsx
import Link from 'next/link';
import {
  Crop,
  CalendarCheck,
  TrendingUp,
  Library,
  ClipboardCheck,
  Keyboard,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { AdSpace } from '@/components/AdSpace';

const flagshipTools = [
  {
    title: 'Photo & Signature Resizer',
    badge: 'mpsconline.gov.in Ready',
    specs: ['Exact 3.5 × 4.5 cm', '20–50 KB Output', 'Instant Client-Side JPEG'],
    description:
      'Stop failing profile uploads. Auto-crop and compress your passport photo and signature to pass strict MPSC/UPSC validation on the very first attempt.',
    href: '/photo-resizer',
    cta: 'Resize Photo & Sign',
    icon: Crop,
  },
  {
    title: 'Printable A4 OMR Generator',
    badge: 'Offline Mocks',
    specs: ['50, 80, 100 Questions', '7-Digit Roll Grid', 'Official 5×5 Block Geometry'],
    description:
      'Download print-ready, 300-DPI vector PDF answer sheets structured exactly like the real MPSC Rajyaseva and Combine screening tests.',
    href: '/omr-generator',
    cta: 'Download OMR PDF',
    icon: ClipboardCheck,
  },
  {
    title: 'Remington Typing Simulator',
    badge: 'Group C Skill Test',
    specs: ['Marathi 30 WPM', 'English 40 WPM', 'Strict 7% Error Rule'],
    description:
      'Practice Clerk-Typist passages using our custom Remington Unicode engine with real-time Velanti tracking and instant disqualification alerts.',
    href: '/typing-simulator',
    cta: 'Launch Typing Test',
    icon: Keyboard,
  },
];

const intelligenceTools = [
  {
    title: 'Historical Cut-Off & Vacancy Explorer',
    specs: '2021–2026 Data',
    description: 'Compare official category-wise cut-off scores paired directly with total declared vacancies across Rajyaseva, PSI, STI, and ASO.',
    href: '/mpsc-cut-offs',
    icon: TrendingUp,
  },
  {
    title: 'Topper Marathi Booklist',
    specs: 'Verified Editions',
    description: 'The exact Marathi reference library recommended by selected officers. Stop reading fragmented notes and switch to standard books.',
    href: '/mpsc-booklist',
    icon: Library,
  },
  {
    title: 'Multi-Exam Eligibility Engine',
    specs: 'Age & Category Check',
    description: 'Enter your birth date and domicile once to instantly verify your age limit and exam eligibility across 7 MPSC state cadres.',
    href: '/eligibility-calculator',
    icon: CalendarCheck,
  },
];

export default function HomePage() {
  return (
    <main
      aria-label="MPSC Aspirant Toolkit"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-8 lg:px-8 space-y-12"
      suppressHydrationWarning
    >
      {/* ── 1. HIGH-AUTHORITY ENTERPRISE HERO ── */}
      <section className="mx-auto max-w-3xl text-center space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-card px-2 py-1 text-xs font-extrabold text-ink shadow-2xs">
          <Sparkles className="h-3.5 w-3.5 text-brand" />
          <span>Built exclusively for Maharashtra Public Service Commission aspirants</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-ink leading-[1.15]">
          Precision utility tools for your <span className="text-brand">MPSC</span> application &amp; skill tests.
        </h1>

        <p className="text-sm sm:text-base font-medium text-muted max-w-3xl mx-auto leading-relaxed">
          Stop struggling with portal upload rejections, broken Marathi keyboard layouts, and disjointed cut-off PDFs. Every tool on this platform runs 100% free, instantly inside your browser.
        </p>

        {/* Micro Trust Bar */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-extrabold text-ink/80 pt-2">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            Group A, B &amp; C Standards
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            Zero Server Uploads (Private)
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            No Ads or Watermarks
          </span>
        </div>
      </section>

      {/* ── 2. FLAGSHIP UTILITIES (Complex Engineering) ── */}
      <section aria-labelledby="flagship-tools-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-200 pb-4 mb-6 gap-2">
          <div>
            <h2 id="flagship-tools-heading" className="text-lg sm:text-xl font-black text-ink">
              Core Technical Utilities
            </h2>
            <p className="text-xs font-medium text-muted mt-1">
              Custom-built application processors and exam simulators.
            </p>
          </div>
          <span className="rounded-lg bg-surface border border-slate-200 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted">
            Instant Execution
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {flagshipTools.map(({ title, badge, specs, description, href, cta, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md min-w-0"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors">
                    <Icon className="h-6 w-6" strokeWidth={2.2} />
                  </div>
                  <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-extrabold uppercase text-emerald-800 shrink-0">
                    {badge}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-ink leading-snug">
                  {title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm font-medium text-muted leading-relaxed">
                  {description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {specs.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-surface border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-bold text-ink"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-extrabold text-brand">
                <span>{cta}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── 3. DATA & INTELLIGENCE SUITE ── */}
      <section aria-labelledby="intelligence-tools-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-200 pb-4 mb-6 gap-2">
          <div>
            <h2 id="intelligence-tools-heading" className="text-lg sm:text-xl font-black text-ink">
              Data &amp; Intelligence Hubs
            </h2>
            <p className="text-xs font-medium text-muted mt-1">
              Verified historical merit trends and candidate references.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {intelligenceTools.map(({ title, specs, description, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-surface/60 p-5 transition-all hover:bg-card hover:border-slate-300 hover:shadow-xs min-w-0"
            >
              <div>
                <div className="flex items-center gap-3 mb-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-ink group-hover:border-brand group-hover:text-brand transition-colors">
                    <Icon className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-ink truncate">{title}</h3>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-brand">
                      {specs}
                    </span>
                  </div>
                </div>
                <p className="text-xs font-medium text-muted leading-relaxed">
                  {description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-end text-muted group-hover:text-ink transition-colors">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom SEO Bridge */}
      <AdSpace type="grid" />
    </main>
  );
}