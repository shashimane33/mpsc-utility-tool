// app/page.tsx
import Link from "next/link";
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
} from "lucide-react";

const primaryTools = [
  {
    title: "Photo & Signature Resizer",
    badge: "Portal Ready",
    specs: ["3.5 × 4.5 cm", "20–50 KB JPEG", "200 DPI Lanczos"],
    description:
      "Auto-crop and binary-compress your passport photo and signature to pass strict mpsconline.gov.in upload validation on the first attempt.",
    href: "/photo-resizer",
    cta: "Resize Photo & Sign",
    icon: Crop,
  },
  {
    title: "Remington Typing Simulator",
    badge: "Skill Test",
    specs: ["Marathi 30 WPM", "English 40 WPM", "Strict 7% Error Rule"],
    description:
      "Practice Clerk-Typist and Tax Assistant passages using our custom Remington Unicode key-mapper with real-time Velanti & ligature helper.",
    href: "/typing-simulator",
    cta: "Start Typing Test",
    icon: Keyboard,
  },
  {
    title: "Multi-Exam Eligibility Engine",
    badge: "2026 GR Updated",
    specs: ["Rajyaseva & PSI", "OBC / EWS / SC / ST", "Exact Day Margin"],
    description:
      "Enter your birth date, domicile, and category once to cross-verify your exact age window and document checklist across 7 MPSC streams.",
    href: "/eligibility-calculator",
    cta: "Check Eligibility",
    icon: CalendarCheck,
  },
  {
    title: "Historical MPSC Cut-Off Explorer",
    badge: "Prelims & Mains",
    specs: ["Rajyaseva", "PSI", "STI", "ASO"],
    description:
      "Compare category-wise and post-wise cut-off trends across Rajyaseva, PSI, STI, and ASO.",
    href: "/mpsc-cut-offs",
    cta: "Check Cut-Offs",
    icon: TrendingUp,
  },
  {
    title: "Printable OMR Sheet Generator",
    badge: "Offline Mock Tests",
    specs: ["50-100 Questions", "A4 PDF"],
    description:
      "Download MPSC-accurate OMR bubble sheets for offline timed mock tests.",
    href: "/omr-generator",
    cta: "Generate OMR Sheets",
    icon: ClipboardCheck,
  },
  {
    title: "MPSC Booklist suite",
    badge: "curated reference books",
    specs: ["Marathi & English", "Topper Recommendations"],
    description:
      "Curated booklist for MPSC aspirants with verified references, toppers' recommendations, and direct purchase links.",
    href: "/mpsc-booklist",
    cta: "View Booklist",
    icon: Library,
  },
];

const secondaryTools = [
  {
  },
];

export default function HomePage() {
  return (
    <main
      aria-label="MPSC Tools Homepage"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      suppressHydrationWarning
    >
      {/* Compact, High-Authority Hero */}
      <div className="mx-auto max-w-3xl text-center mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-card px-3.5 py-1 text-xs font-bold text-ink shadow-2xs mb-4">
          <Sparkles className="h-3.5 w-3.5 text-brand" />
          <span>Built exclusively for Maharashtra Public Service Commission aspirants</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl leading-[1.12]">
          Precision utilities for your <span className="text-brand">MPSC</span> application &amp; skill tests.
        </h1>

        <p className="mt-3.5 text-sm sm:text-base text-muted max-w-2xl mx-auto leading-relaxed">
          Stop fighting portal upload rejections, broken Marathi keyboard layouts, and confusing age relaxation GRs. Every tool runs 100% free inside your browser.
        </p>

        {/* Micro Trust Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-ink/80">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Unified Group A, B &amp; C Standards
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Remington Unicode Marathi Engine
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            No Login or Watermarks
          </span>
        </div>
      </div>

      {/* Primary Flagship Tools (3-Column High-Impact Cards) */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-muted">
            Core Exam Utilities
          </h2>
          <span className="text-xs font-semibold text-muted">
            Instant browser execution
          </span>
        </div>

        <ul className="grid list-none grid-cols-1 gap-5 p-0 lg:grid-cols-3">
          {primaryTools.map(({ title, badge, specs, description, href, cta, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand/50 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <div>
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors">
                      <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      {badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-ink group-hover:text-brand transition-colors">
                    {title}
                  </h3>

                  <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                    {description}
                  </p>

                  {/* Technical Spec Pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {specs.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-surface border border-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-ink/80"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-extrabold text-brand">
                  <span>{cta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Secondary / Reference Suite */}
      {/* <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-muted">
            Preparation &amp; Reference Tools
          </h2>
        </div>

        <ul className="grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
          {secondaryTools.map(({ title, specs, description, href, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-card/70 p-5 transition-all hover:bg-card hover:border-slate-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink group-hover:bg-brand/10 group-hover:text-brand transition-colors">
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-ink">{title}</h3>
                      <span className="block text-[11px] font-semibold text-brand">
                        {specs}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div> */}
    </main>
  );
}