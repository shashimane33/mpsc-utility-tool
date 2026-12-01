"use client";

import { useState } from "react";
import Link from "next/link";

interface UtilityMarqueeCard {
  href: string;
  title: string;
  subtitle: string;
  badge: string;
  accentBg: string;
  preview: React.ReactNode;
}

const UTILITY_CARDS: UtilityMarqueeCard[] = [
  {
    href: "/photo-resizer",
    title: "Photo & Signature Resizer",
    subtitle: "Passport crop & KB optimizer for mpsconline.gov.in",
    badge: "3.5×4.5 cm • 20–50 KB",
    accentBg: "bg-amber-50/40 border-amber-200/80",
    preview: (
      <div className="flex items-center justify-center gap-3 rounded-lg bg-white/95 p-2.5 ring-1 ring-amber-200/60">
        <div className="relative flex h-12 w-10 items-center justify-center rounded-md border-2 border-dashed border-amber-500 bg-slate-900 text-[9px] font-bold text-white">
          <div className="h-4 w-4 rounded-full border border-amber-300/80 bg-amber-400/20" />
          <span className="absolute -bottom-1.5 rounded bg-amber-500 px-1 text-[8px] font-black text-slate-950">
            3.5×4.5
          </span>
        </div>
        <div className="flex h-9 w-20 items-center justify-center rounded-md border border-slate-200 bg-slate-50 font-serif text-xs italic text-slate-500">
          Signature
        </div>
      </div>
    ),
  },
  {
    href: "/omr-generator",
    title: "Printable A4 OMR Generator",
    subtitle: "Print-ready vector answer sheets with roll grids",
    badge: "50 / 80 / 100 Qs",
    accentBg: "bg-slate-50/60 border-slate-200",
    preview: (
      <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 1, 2, 3].map((col) => (
            <div key={col} className="space-y-1">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center justify-center gap-1">
                  {[0, 1, 2, 3].map((b) => (
                    <span
                      key={b}
                      className={`h-2 w-2 rounded-full border ${
                        col === 0 && row === 1 && b === 2
                          ? "border-slate-900 bg-slate-900"
                          : "border-slate-400 bg-white"
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    href: "/typing-simulator",
    title: "Marathi Remington Typing",
    subtitle: "Unicode skill-test drill with Velanti accuracy tracking",
    badge: "30 WPM • 7% Error",
    accentBg: "bg-orange-50/40 border-orange-200/80",
    preview: (
      <div className="rounded-lg bg-white p-2.5 ring-1 ring-orange-200/70">
        <div className="flex items-center justify-center gap-2">
          {["क", "म", "त", "र"].map((key) => (
            <span
              key={key}
              className="font-devanagari flex h-8 w-8 items-center justify-center rounded-lg border border-b-2 border-slate-300 bg-slate-50 text-sm font-bold text-slate-800 shadow-2xs"
            >
              {key}
            </span>
          ))}
        </div>
      </div>
    ),
  },
  {
    href: "/mpsc-cut-offs",
    title: "Historical Cut-Off Explorer",
    subtitle: "Category-wise qualifying marks paired with vacancies",
    badge: "Official Result PDFs",
    accentBg: "bg-indigo-50/40 border-indigo-200/80",
    preview: (
      <div className="flex items-center justify-center rounded-lg bg-white p-2 ring-1 ring-indigo-200/70">
        <svg viewBox="0 0 180 44" className="h-10 w-full" aria-hidden="true">
          <path
            d="M 8 34 L 42 25 L 76 29 L 112 14 L 144 19 L 172 9"
            fill="none"
            stroke="#FF6B00"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="112" cy="14" r="3.5" fill="#FF6B00" />
          <circle cx="172" cy="9" r="3.5" fill="#0F172A" />
        </svg>
      </div>
    ),
  },
  {
    href: "/mpsc-booklist",
    title: "Standard Marathi Booklist",
    subtitle: "Ranker-recommended editions for Prelims & Mains",
    badge: "Topper Verified",
    accentBg: "bg-emerald-50/40 border-emerald-200/80",
    preview: (
      <div className="flex items-end justify-center gap-1.5 rounded-lg bg-white px-4 py-2 ring-1 ring-emerald-200/70">
        <div className="h-9 w-6 rounded-t bg-slate-800" />
        <div className="h-11 w-6 rounded-t bg-[#FF6B00]" />
        <div className="h-8 w-6 rounded-t bg-emerald-600" />
        <div className="h-10 w-6 rounded-t bg-indigo-600" />
      </div>
    ),
  },
  {
    href: "/eligibility-calculator",
    title: "Age & Eligibility Engine",
    subtitle: "Instant age window & attempt check per MPSC GR",
    badge: "7 MPSC Cadres",
    accentBg: "bg-amber-50/35 border-slate-200",
    preview: (
      <div className="space-y-1 rounded-lg bg-white p-2 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <span>✓ Open / OBC / EWS</span>
          <span className="text-emerald-700">Eligible</span>
        </div>
        <div className="flex items-center justify-between">
          <span>✓ Attempt Limits</span>
          <span className="text-slate-500">Checked</span>
        </div>
      </div>
    ),
  },
];

function MarqueeTrack({ hidden }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-stretch gap-4 pr-4 sm:gap-5 sm:pr-5"
    >
      {UTILITY_CARDS.map((card) => (
        <Link
          key={`${hidden ? "dup-" : ""}${card.href}`}
          href={card.href}
          tabIndex={hidden ? -1 : undefined}
          className={`group flex w-[265px] shrink-0 flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md sm:w-[300px] sm:p-5 ${card.accentBg}`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md border border-amber-200/80 bg-amber-50/90 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                {card.badge}
              </span>
              <span
                aria-hidden="true"
                className="text-xs font-bold text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF6B00]"
              >
                →
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900 group-hover:text-[#FF6B00]">
              {card.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
              {card.subtitle}
            </p>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50/80 p-3">{card.preview}</div>
        </Link>
      ))}
    </div>
  );
}

export function UtilitiesMarquee() {
  const [touchPaused, setTouchPaused] = useState(false);

  return (
    <section
      aria-labelledby="utilities-marquee-heading"
      className="bg-blueprint-light border-t border-slate-200 py-14 lg:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
          Essential Exam &amp; Application Suite
        </span>
        <h2
          id="utilities-marquee-heading"
          className="mt-3 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl"
        >
          Free MPSC Utilities
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm font-medium text-slate-600">
          Zero watermarks, zero sign-ups—purpose-built utilities calibrated for
          MahaOnline uploads, OMR practice, Remington typing, and official GR
          rules.
        </p>
      </div>

      <div
        className="marquee-wrapper no-scrollbar relative mt-8 w-full overflow-hidden py-2"
        onTouchStart={() => setTouchPaused(true)}
        onTouchEnd={() => setTouchPaused(false)}
        onTouchCancel={() => setTouchPaused(false)}
        onPointerDown={() => setTouchPaused(true)}
        onPointerUp={() => setTouchPaused(false)}
        onPointerCancel={() => setTouchPaused(false)}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#FAF9F6] to-transparent sm:w-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#FAF9F6] to-transparent sm:w-20"
        />

        <div
          className="animate-marquee flex w-max"
          style={touchPaused ? { animationPlayState: "paused" } : undefined}
        >
          <MarqueeTrack />
          <MarqueeTrack hidden />
        </div>
      </div>

      <div className="mt-6 text-center">
        <Link
          href="/privacy-policy"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800 transition-colors hover:bg-emerald-100"
        >
          100% Browser-Local • Zero File Uploads
        </Link>
      </div>
    </section>
  );
}
