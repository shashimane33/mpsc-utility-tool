// app/contact/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { Mail, Sparkles, Bug, FileCheck2, ArrowUpRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact & Sponsorship Inquiries | MPSC.ai',
  description:
    'Report a technical bug, suggest a new MPSC exam dataset, or inquire about native academic sponsorships on MPSC.ai.',
  alternates: { canonical: 'https://mpsc.ai/contact' },
};

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="text-center space-y-3 max-w-2xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
          Get in Touch
        </h1>
        <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
          Spotted a discrepancy in a historical cut-off table, found a bug in the Remington typing mapper, or want to sponsor a tool for Maharashtra aspirants?
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Aspirant Technical Support */}
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 border border-slate-200 text-slate-900">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-black text-slate-950">
              Aspirant Support &amp; Data Corrections
            </h2>
            <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
              For typing keystroke bugs, MahaOnline photo resizer feedback, or official MPSC result PDF cut-off additions, email our engineering team directly.
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                <Bug className="h-3.5 w-3.5 text-amber-600" /> Typing Engine Bugs
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" /> Cut-Off Updates
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <a
              href="mailto:mpsc.ai.support@gmail.com?subject=MPSC.ai%20Support%20or%20Feedback"
              className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-5 py-3.5 text-xs sm:text-sm font-extrabold text-white hover:bg-slate-800 transition-colors"
            >
              <span>mpsc.ai.support@gmail.com</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
            <p className="mt-2 text-[11px] font-bold text-slate-500 text-center">
              Typical response window: 24–48 hours
            </p>
          </div>
        </div>

        {/* Card 2: Coaching & Publication Sponsorships */}
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-7 text-white shadow-lg flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
              <Sparkles className="h-6 w-6 fill-current" />
            </div>
            <span className="inline-block rounded bg-indigo-500/30 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-indigo-200">
              Partner Spotlight
            </span>
            <h2 className="text-xl font-black text-white font-devanagari">
              Coaching &amp; Publication Sponsorships (जाहिरात व भागीदारी)
            </h2>
            <p className="text-xs sm:text-sm font-medium text-slate-300 leading-relaxed">
              Feature your MPSC Rajyaseva / Combined batch, test series, or standard reference book natively across all 6 high-intent utility pages.
            </p>
          </div>

          <div className="pt-4 border-t border-white/10">
            <a
              href="mailto:mpsc.ai.support@gmail.com?subject=MPSC.ai%20Sponsorship%20Inquiry"
              className="flex w-full items-center justify-between rounded-xl bg-amber-400 px-5 py-3.5 text-xs sm:text-sm font-black text-slate-950 hover:bg-amber-300 transition-colors"
            >
              <span>Inquire About Sponsorships</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
            <p className="mt-2 text-[11px] font-bold text-slate-400 text-center">
              Native, zero-CLS placement • High-intent Maharashtra traffic
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}