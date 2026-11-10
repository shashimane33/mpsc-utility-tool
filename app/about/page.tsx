// app/about/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Landmark, ShieldAlert, ArrowRight } from 'lucide-react';
import ToolLinkMesh from '@/components/ToolLinkMesh';

export const metadata: Metadata = {
  title: 'About MPSC.ai — Precision Utilities for Maharashtra Civil Services Aspirants',
  description:
    'Learn how MPSC.ai solves technical application hurdles, Remington Marathi typing accuracy, and historical cut-off analysis for MPSC aspirants.',
  alternates: { canonical: 'https://mpsc.ai/about' },
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <header className="text-center space-y-4 border-b border-slate-200 pb-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1 text-xs font-extrabold text-amber-900">
          <Landmark className="h-3.5 w-3.5 text-amber-600" />
          <span>Engineered for Maharashtra State Services</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-950">
          Built for MPSC Aspirants.
        </h1>
        <p className="mx-auto max-w-2xl text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
          MPSC.ai is an independent, distraction-free utility platform designed to eliminate the technical hurdles faced during Maharashtra Public Service Commission exam preparation and portal application formatting.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-7 space-y-4">
          <h2 className="text-xl sm:text-2xl font-black text-slate-950">
            Why We Built MPSC.ai
          </h2>
          <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            Most online typing tools are gamified, cluttered with pop-ups, or lack the strict Remington Unicode Marathi keystroke rules mandated by the commission. Similarly, formatting application photos and signatures to exact pixel and KB limits often forces candidates to rely on sketchy upload websites or paid cyber-cafe software.
          </p>
          <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            We built MPSC.ai to provide clean, accurate, and 100% browser-native tooling that mirrors the actual MPSC exam environment, official Government Resolutions (GRs), and MahaOnline portal specifications.
          </p>
        </div>

        <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-base font-black text-slate-950">
            Platform Engineering Standards
          </h3>
          <ul className="space-y-3 text-xs sm:text-sm font-bold text-slate-800">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Zero distractions during active Group C typing skill tests.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Strict adherence to the MPSC 7% error disqualification rule.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Exact 20–50 KB photo &amp; 10–20 KB signature client-side compression.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>No account creation, phone OTPs, or paywalls required.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Institutional Disclaimer Box */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 flex items-start gap-3.5">
        <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
          <strong className="font-black text-slate-950">Official Disclaimer:</strong> MPSC.ai is an independent educational utility initiative. We are not affiliated with, endorsed by, or officially connected to the Government of Maharashtra or the Maharashtra Public Service Commission. Always verify final application rules on the official{' '}
          <a
            href="https://mpsc.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-extrabold underline text-amber-900 hover:text-amber-700"
          >
            mpsc.gov.in
          </a>{' '}
          portal.
        </p>
      </div>

      <ToolLinkMesh currentPath="/about" />
    </main>
  );
}