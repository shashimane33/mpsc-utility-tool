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
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://mpsc.ai"),
  title: {
    default: "MPSC.ai – Precision Utilities & Cut-Off Intelligence for Maharashtra Aspirants",
    template: "%s | MPSC.ai",
  },
  description:
    "Official-grade MPSC utilities: Historical Cut-Off & Vacancy Explorer, Topper Marathi Booklist, 300-DPI OMR Sheet Generator, Photo/Signature Resizer, Remington Typing Simulator, and Age Eligibility Calculator.",
};

const primaryNav = [
  { name: "Cut-Off Explorer", href: "/mpsc-cut-offs", icon: TrendingUp },
  { name: "Topper Booklist", href: "/mpsc-booklist", icon: Library },
  { name: "OMR Generator", href: "/omr-generator", icon: ClipboardCheck },
  { name: "Photo Resizer", href: "/photo-resizer", icon: Crop },
];

const allTools = [
  {
    name: "Historical Cut-Off Explorer",
    desc: "Multi-year Prelims & Mains merit vs. vacancies",
    href: "/mpsc-cut-offs",
    icon: TrendingUp,
    badge: "Updated",
  },
  {
    name: "Topper Marathi Booklist",
    desc: "Standard Marathi reference books for Rajyaseva & Combine",
    href: "/mpsc-booklist",
    icon: Library,
    badge: "Marathi",
  },
  {
    name: "Printable OMR Sheet Generator",
    desc: "50, 80 & 100-question A4 practice OMR PDFs",
    href: "/omr-generator",
    icon: ClipboardCheck,
    badge: "A4 PDF",
  },
  {
    name: "Photo & Signature Resizer",
    desc: "Exact 20–50 KB & 3.5×4.5 cm portal compliance",
    href: "/photo-resizer",
    icon: Crop,
    badge: "Popular",
  },
  {
    name: "Remington Typing Simulator",
    desc: "Marathi 30 WPM & English 40 WPM skill test",
    href: "/typing-simulator",
    icon: Keyboard,
    badge: null,
  },
  {
    name: "Age & Category Eligibility Engine",
    desc: "Age limit, attempts & reservation calculator",
    href: "/eligibility-calculator",
    icon: CalendarCheck,
    badge: null,
  },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <body
        className={`${inter.className} min-h-screen flex flex-col bg-surface text-ink antialiased selection:bg-brand/15 selection:text-brand`}
        suppressHydrationWarning
      >
        <header
          className="sticky top-0 z-50 border-b border-slate-200 bg-card/95 backdrop-blur-md"
          suppressHydrationWarning
        >
          <nav
            aria-label="Global Navigation"
            className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
          >
            {/* Left: Brand Identity + Primary Utilities */}
            <div className="flex items-center gap-6 xl:gap-8">
              <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 256 256"
                  className="h-8 w-8 shadow-2xs transition-transform group-hover:scale-105"
                  aria-hidden="true"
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
                  <span className="ml-2 hidden sm:inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted border border-slate-200">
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
                    className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-ink hover:bg-slate-100 transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 text-muted" />
                    {name}
                  </Link>
                ))}

                {/* Mega-Dropdown for All 6 Utilities */}
                <div className="group relative ml-1">
                  <button
                    type="button"
                    className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-ink hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer"
                  >
                    All 6 Utilities
                    <ChevronDown className="h-3.5 w-3.5 text-muted transition-transform duration-150 group-hover:rotate-180" />
                  </button>

                  <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <div className="w-[520px] rounded-2xl border border-slate-200 bg-card p-3.5 shadow-xl">
                      <div className="mb-2 flex items-center justify-between px-2 py-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
                          Complete MPSC Aspirant Suite
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700">
                          100% Free &amp; Ad-Light
                        </span>
                      </div>
                      <ul className="grid grid-cols-2 gap-1.5">
                        {allTools.map(({ name, desc, href, icon: Icon, badge }) => (
                          <li key={href}>
                            <Link
                              href={href}
                              className="flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface group/item"
                            >
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-surface text-ink group-hover/item:border-brand group-hover/item:bg-brand group-hover/item:text-white transition-colors">
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-xs font-extrabold text-ink">
                                    {name}
                                  </span>
                                  {badge && (
                                    <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-muted">
                                      {badge}
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[11px] font-medium text-muted mt-0.5">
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

            {/* Right: Genuine Privacy Badge & Mobile Menu */}
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>100% Client-Side • Zero Data Uploads</span>
              </div>

              {/* Mobile Dropdown Trigger */}
              <div className="group relative lg:hidden">
                <button
                  type="button"
                  aria-label="Open MPSC Tools Menu"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-3.5 py-2 text-xs font-extrabold text-ink hover:bg-slate-100"
                >
                  All Tools
                  <ChevronDown className="h-3.5 w-3.5 text-muted" />
                </button>
                <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <ul className="w-72 rounded-2xl border border-slate-200 bg-card p-2.5 shadow-xl space-y-1">
                    {allTools.map(({ name, desc, href, icon: Icon }) => (
                      <li key={href}>
                        <Link
                          href={href}
                          className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-ink hover:bg-surface"
                        >
                          <Icon className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="block font-extrabold text-ink truncate">
                              {name}
                            </span>
                            <span className="block text-[11px] font-medium text-muted truncate">
                              {desc}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </nav>
        </header>

        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}