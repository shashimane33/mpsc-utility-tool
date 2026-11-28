// components/Footer.tsx
import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Landmark } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white">
                <Landmark className="h-4 w-4" strokeWidth={2.3} />
              </div>
              <span className="text-lg font-black tracking-tight text-slate-950">
                MPSC<span className="text-amber-600">.ai</span>
              </span>
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                MAHARASHTRA ASPIRANT SUITE
              </span>
            </div>

            <p className="text-xs sm:text-sm font-medium text-slate-700 max-w-sm leading-relaxed">
              Precision client-side utilities and verified historical datasets built for Maharashtra Public Service Commission (Rajyaseva, Group B &amp; Group C) aspirants.
            </p>

            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Browser-local utilities (zero file uploads) • Account-synced MPSC Prep progress</span>
            </div>
          </div>

          {/* Utilities Column */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-950">
              MPSC Exam Utilities &amp; Data Hubs
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs sm:text-sm font-bold text-slate-700">
              <Link href="/prep" className="hover:text-amber-600 transition-colors">
                MPSC Prep
              </Link>
              <Link href="/prep/previous-papers" className="hover:text-amber-600 transition-colors">
                Previous Year Papers
              </Link>
              <Link href="/mpsc-cut-offs" className="hover:text-amber-600 transition-colors">
                MPSC Cut-Off Explorer
              </Link>
              <Link href="/mpsc-booklist" className="hover:text-amber-600 transition-colors">
                Topper Marathi Booklist
              </Link>
              <Link href="/omr-generator" className="hover:text-amber-600 transition-colors">
                Practice OMR PDF Sheet
              </Link>
              <Link href="/photo-resizer" className="hover:text-amber-600 transition-colors">
                Photo &amp; Sign Resizer
              </Link>
              <Link href="/typing-simulator" className="hover:text-amber-600 transition-colors">
                Remington Typing Test
              </Link>
              <Link href="/eligibility-calculator" className="hover:text-amber-600 transition-colors">
                Age Eligibility Calculator
              </Link>
            </div>
          </div>

          {/* Platform & Compliance Column */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-950">
              Platform &amp; Compliance
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm font-bold text-slate-700">
              <li>
                <Link href="/about" className="hover:text-amber-600 transition-colors">
                  About MPSC.ai
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-amber-600 transition-colors">
                  Contact &amp; Sponsorships
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-amber-600 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-of-service" className="hover:text-amber-600 transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-slate-600">
          <p>© 2026 MPSC.ai. Independently engineered for Maharashtra civil services aspirants.</p>
          <p>
            Not affiliated with the official mpsc.gov.in portal. All cut-offs sourced from official commission result PDFs.
          </p>
        </div>
      </div>
    </footer>
  );
}