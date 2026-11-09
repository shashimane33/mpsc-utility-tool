// app/layout.tsx
import { Inter } from "next/font/google";
import Link from "next/link";
import {
  ChevronDown,
  Crop,
  Keyboard,
  CalendarCheck,
  TrendingUp,
  ClipboardCheck,
  Library,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import "./globals.css";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "MPSC.ai – Precision Utilities for Maharashtra Public Service Aspirants",
  description:
    "Client-side photo & signature resizer, Remington Marathi typing simulator, and multi-cadre eligibility engine built for MPSC exams.",
};

const primaryNav = [
  { name: "Photo & Sign Resizer", href: "/photo-resizer", icon: Crop },
  { name: "Typing Simulator", href: "/typing-simulator", icon: Keyboard },
  { name: "Eligibility Engine", href: "/eligibility-calculator", icon: CalendarCheck },
];

const allTools = [
  {
    name: "Photo & Signature Resizer",
    desc: "Exact 20–50 KB & 3.5×4.5 cm output",
    href: "/photo-resizer",
    icon: Crop,
    live: true,
  },
  {
    name: "Remington Typing Simulator",
    desc: "Marathi 30 WPM & English 40 WPM",
    href: "/typing-simulator",
    icon: Keyboard,
    live: true,
  },
  {
    name: "Multi-Exam Eligibility Engine",
    desc: "Age, domicile & category matrix",
    href: "/eligibility-calculator",
    icon: CalendarCheck,
    live: true,
  },
  {
    name: "Historical MPSC Cut-Off Explorer",
    desc: "Prelims & Mains category trends",
    href: "/mpsc-cut-offs",
    icon: TrendingUp,
    live: false,
  },
  {
    name: "Printable OMR Generator",
    desc: "100 & 200 question practice sheets",
    href: "/omr-generator",
    icon: ClipboardCheck,
    live: false,
  },
  {
    name: "Standard Booklist Directory",
    desc: "Verified Prelims & Mains sources",
    href: "/mpsc-booklist",
    icon: Library,
    live: false,
  },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <body
        className={`${inter.className} bg-surface text-ink antialiased selection:bg-brand/15 selection:text-brand`}
        suppressHydrationWarning
      >
        <header
          className="sticky top-0 z-50 border-b border-slate-200/90 bg-card/95 backdrop-blur-md"
          suppressHydrationWarning
        >
          <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            {/* Left: Brand Identity + Primary Utilities */}
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2.5 group">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 256 256"
                  className="h-8 w-8 drop-shadow-sm"
                >
                  <rect width="256" height="256" rx="56" fill="#FF6B00" />
                  <path
                    d="M 58 190 L 58 66 L 88 66 L 128 134 L 168 66 L 198 66 L 198 190 L 168 190 L 168 116 L 136 170 L 120 170 L 88 116 L 88 190 Z"
                    fill="#FFFFFF"
                  />
                </svg>
                <div className="flex items-baseline">
                  <span className="text-xl font-black tracking-tight text-ink">
                    MPSC
                  </span>
                  <span className="text-xl font-black tracking-tight text-brand">
                    .ai
                  </span>
                  <span className="ml-2 hidden sm:inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted border border-slate-200/80">
                    Maharashtra
                  </span>
                </div>
              </Link>

              {/* Desktop Direct Links */}
              <div className="hidden lg:flex items-center gap-1">
                {primaryNav.map(({ name, href, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-ink/80 hover:bg-slate-100 hover:text-ink transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 text-brand" />
                    {name}
                  </Link>
                ))}

                {/* Rich Mega-Dropdown for All Utilities */}
                <div className="group relative ml-1">
                  <button
                    type="button"
                    className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-ink/80 hover:bg-slate-100 hover:text-ink transition-colors focus:outline-none"
                  >
                    All Utilities
                    <ChevronDown className="h-3.5 w-3.5 text-muted transition-transform duration-150 group-hover:rotate-180" />
                  </button>

                  <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100">
                    <div className="w-[480px] rounded-2xl border border-slate-200 bg-card p-3 shadow-xl">
                      <div className="mb-2 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                        MPSC Aspirant Toolkit
                      </div>
                      <ul className="grid grid-cols-2 gap-1.5">
                        {allTools.map(({ name, desc, href, icon: Icon, live }) => (
                          <li key={href}>
                            <Link
                              href={href}
                              className="flex items-start gap-2.5 rounded-xl p-2.5 transition-colors hover:bg-surface group/item"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand group-hover/item:bg-brand group-hover/item:text-white transition-colors">
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-xs font-bold text-ink">
                                    {name}
                                  </span>
                                  {!live && (
                                    <span className="rounded bg-slate-100 px-1 py-0.2 text-[9px] font-bold uppercase text-muted">
                                      Soon
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[11px] text-muted mt-0.5">
                                  {desc}
                                </p>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Genuine Privacy Badge & Quick Mobile Access */}
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-[11px] font-bold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>100% Client-Side • Zero Data Uploads</span>
              </div>

              {/* Mobile Dropdown Trigger */}
              <div className="group relative lg:hidden">
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-xs font-bold text-ink"
                >
                  Tools
                  <ChevronDown className="h-3.5 w-3.5 text-muted" />
                </button>
                <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <ul className="w-64 rounded-xl border border-slate-200 bg-card p-2 shadow-xl space-y-1">
                    {allTools.map(({ name, href, icon: Icon }) => (
                      <li key={href}>
                        <Link
                          href={href}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-ink hover:bg-surface hover:text-brand"
                        >
                          <Icon className="h-4 w-4 text-brand" />
                          {name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </nav>
        </header>

        <div>{children}</div>
        <Footer />
      </body>
    </html>
  );
}