// app/terms-of-service/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { ShieldAlert, Scale, FileWarning, ServerCrash, CheckCircle2, Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service & Legal Disclaimer | MPSC.ai',
  description:
    'Official terms of use, non-affiliation disclaimer, and applicant verification responsibilities for using the MPSC.ai utility suite.',
  alternates: { canonical: 'https://mpsc.ai/terms-of-service' },
};

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      {/* Enterprise Header */}
      <header className="text-center space-y-3 border-b border-slate-200 pb-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-extrabold text-amber-900">
          <Scale className="h-4 w-4 text-amber-600" />
          <span>Platform Usage &amp; Compliance Agreement</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
          Terms of Service
        </h1>
        <p className="text-xs sm:text-sm font-bold text-slate-600">
          Please read these terms carefully before using MPSC.ai utilities and datasets.
        </p>
      </header>

      {/* 1. Prominent Non-Affiliation Disclaimer Banner */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-6 sm:p-7 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-2xs mt-0.5">
            <ShieldAlert className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-black text-slate-950">
              1. Strict Disclaimer of Government Affiliation
            </h2>
            <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
              MPSC.ai is an independent, privately-engineered educational utility platform. We are{' '}
              <strong className="font-black underline">NOT</strong> affiliated with, endorsed by, authorized by, or in any way officially connected with the{' '}
              <strong className="font-extrabold">Maharashtra Public Service Commission (MPSC)</strong>, MahaOnline, or the Government of Maharashtra. Official commission notifications should always be verified at{' '}
              <a
                href="https://mpsc.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-black text-amber-900 underline hover:text-amber-700"
              >
                mpsc.gov.in
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Core Legal Sections */}
      <div className="space-y-6">
        {/* Section 2: Tool Usage and Applicant Responsibility */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-indigo-600 shrink-0" />
            <h2 className="text-lg font-black text-slate-950">
              2. Tool Usage &amp; Applicant Verification Responsibility
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            All utilities on MPSC.ai—including the Photo &amp; Signature Resizer, Printable A4 OMR Generator, Remington Marathi Typing Simulator, Historical Cut-Off Explorer, and Age Eligibility Engine—are provided on an &quot;as is&quot; and &quot;as available&quot; basis for candidate convenience and mock practice.
          </p>
          <ul className="list-disc pl-5 space-y-2.5 text-sm font-medium text-slate-700 leading-relaxed">
            <li>
              <strong className="font-extrabold text-slate-900">Application Uploads:</strong> While our Photo &amp; Signature Resizer is calibrated to standard MPSC pixel dimensions (`275×354 px` and `275×118 px`) and KB limits (`20–50 KB` and `10–20 KB`), it remains the <strong className="font-extrabold text-slate-900">sole responsibility of the applicant</strong> to preview and verify that their final uploaded files comply with the latest exam advertisement before submitting their form on `mpsconline.gov.in`.
            </li>
            <li>
              <strong className="font-extrabold text-slate-900">Skill Test Practice:</strong> Clearing mock passages on our Remington Typing Simulator does not guarantee qualification in the official MPSC Group C skill test examination.
            </li>
            <li>
              <strong className="font-extrabold text-slate-900">Eligibility &amp; Cut-Offs:</strong> Reservation rules, SEBC/EWS notifications, and upper-age relaxations are subject to new Government Resolutions (GRs). Always cross-check your eligibility against the official PDF advertisement of the respective examination year.
            </li>
          </ul>
        </section>

        {/* Section 3: Limitation of Liability */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <FileWarning className="h-5 w-5 text-amber-600 shrink-0" />
            <h2 className="text-lg font-black text-slate-950">
              3. Limitation of Liability
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            In no event shall MPSC.ai, its developers, or contributors be held liable for any direct, indirect, incidental, or consequential damages arising out of the use or inability to use our tools. We accept zero liability for rejected MPSC portal applications, incorrect age calculations, form submission errors, or examination disqualifications.
          </p>
        </section>

        {/* Section 4: Fair Use & Infrastructure Protection */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <ServerCrash className="h-5 w-5 text-rose-600 shrink-0" />
            <h2 className="text-lg font-black text-slate-950">
              4. Fair Use &amp; Anti-Scraping Policy
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            You agree to use this platform strictly for personal, non-commercial exam preparation. Automated scraping of our curated cut-off JSON datasets, bulk-botting the passage APIs, or attempting to disrupt the Cloudflare edge infrastructure powering MPSC.ai is strictly prohibited and will result in an automated WAF / IP-level block.
          </p>
        </section>

        {/* Section 5: Contact */}
        <section className="rounded-2xl border border-slate-200 bg-slate-100/80 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-950 flex items-center gap-2">
              <Mail className="h-4 w-4 text-amber-600" />
              <span>Questions Regarding These Terms?</span>
            </h3>
            <p className="text-xs font-medium text-slate-600">
              Reach out to our team for data corrections, compliance inquiries, or feedback.
            </p>
          </div>
          <a
            href="mailto:mpsc.ai.support@gmail.com"
            className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors"
          >
            mpsc.ai.support@gmail.com
          </a>
        </section>
      </div>
    </main>
  );
}