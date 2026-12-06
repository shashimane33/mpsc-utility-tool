'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useFeedback } from '@/components/feedback/FeedbackContext';

export default function Footer() {
  const { openFeedback } = useFeedback();
  return (
    <footer className="border-t border-slate-800/80 bg-[#0B0F19] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-3.5 md:col-span-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <BrandLogo variant="dark" size="sm" />
              <span className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                MAHARASHTRA ASPIRANT SUITE
              </span>
            </div>

            <p className="max-w-sm text-xs leading-relaxed font-medium text-slate-400 sm:text-sm">
              Verified MPSC previous year papers, subject analytics, and
              precision exam utilities built for Rajyaseva, Group B, and Group C
              aspirants.
            </p>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/70 bg-emerald-950/60 px-2.5 py-1.5 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                100% browser-local utilities • Account-synced MPSC Prep progress
              </span>
            </div>
          </div>

          {/* Middle Column: MPSC Prep & Utilities */}
          <div className="space-y-3 md:col-span-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              MPSC Prep &amp; Utilities
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold text-slate-400 sm:text-sm">
              <Link
                href="/prep"
                className="transition-colors hover:text-[#FF6B00]"
              >
                MPSC Prep
              </Link>
              <Link
                href="/prep/previous-papers"
                className="transition-colors hover:text-white"
              >
                Previous Year Papers
              </Link>
              <Link
                href="/mpsc-cut-offs"
                className="transition-colors hover:text-white"
              >
                MPSC Cut-Off Explorer
              </Link>
              <Link
                href="/mpsc-booklist"
                className="transition-colors hover:text-white"
              >
                Topper Marathi Booklist
              </Link>
              <Link
                href="/omr-generator"
                className="transition-colors hover:text-white"
              >
                Practice OMR PDF Sheet
              </Link>
              <Link
                href="/photo-resizer"
                className="transition-colors hover:text-white"
              >
                Photo &amp; Sign Resizer
              </Link>
              <Link
                href="/typing-simulator"
                className="transition-colors hover:text-white"
              >
                Remington Typing Test
              </Link>
              <Link
                href="/eligibility-calculator"
                className="transition-colors hover:text-white"
              >
                Age Eligibility Calculator
              </Link>
            </div>
          </div>

          {/* Right Column: Platform & Compliance */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Platform &amp; Compliance
            </h3>
            <ul className="space-y-2.5 text-xs font-semibold text-slate-400 sm:text-sm">
              <li>
                <Link
                  href="/about"
                  className="transition-colors hover:text-white"
                >
                  About MPSC.ai
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="transition-colors hover:text-white"
                >
                  Contact &amp; Sponsorships
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="transition-colors hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-of-service"
                  className="transition-colors hover:text-white"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openFeedback()}
                  className="cursor-pointer transition-colors hover:text-white"
                >
                  Feedback
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs font-medium text-slate-500 sm:flex-row">
          <p>
            © 2026 MPSC.ai. Independently engineered for Maharashtra civil
            services aspirants.
          </p>
          <p>
            Not affiliated with the official mpsc.gov.in portal. All cut-offs
            sourced from official commission result PDFs.
          </p>
        </div>
      </div>
    </footer>
  );
}
