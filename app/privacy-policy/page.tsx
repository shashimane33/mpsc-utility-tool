// app/privacy-policy/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { ShieldCheck, Lock, EyeOff, Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy & Client-Side Data Security | MPSC.ai',
  description:
    'Learn how MPSC.ai processes your photos, signatures, and exam calculations 100% locally inside your web browser with zero server uploads.',
  alternates: { canonical: 'https://mpsc.ai/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <header className="text-center space-y-3 border-b border-slate-200 pb-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Zero-Upload Browser Architecture</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
          Privacy &amp; Data Security Policy
        </h1>
        <p className="text-xs sm:text-sm font-bold text-slate-600">
          Effective &amp; Last Verified: November 2026
        </p>
      </header>

      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-amber-600 shrink-0" />
            <h2 className="text-lg font-black text-slate-950">
              1. 100% Client-Side Processing (Zero Server Uploads)
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            We engineered MPSC.ai so that you never have to trust a remote server with your personal documents. When you use the <strong>MPSC Photo &amp; Signature Resizer</strong> or generate a <strong>Practice OMR Sheet PDF</strong>, all image cropping, HTML5 Canvas compression, and PDF rendering happen strictly inside your device&apos;s local memory (RAM).
          </p>
          <p className="text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl p-4">
            Your passport photographs, signatures, and birth dates are never transmitted to, stored on, or logged by any external cloud server.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <EyeOff className="h-5 w-5 text-indigo-600 shrink-0" />
            <h2 className="text-lg font-black text-slate-950">
              2. Local Storage, Analytics &amp; Educational Sponsorships
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            MPSC.ai does not require user registration, phone numbers, or email logins to access any utility.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm font-medium text-slate-700 leading-relaxed">
            <li>
              <strong>Browser LocalStorage:</strong> We may store non-sensitive preferences (such as your last selected exam filter or typing test duration) locally in your browser so you don&apos;t have to reconfigure the tool on every visit.
            </li>
            <li>
              <strong>Privacy-First Telemetry:</strong> We use aggregated, anonymized traffic metrics to monitor page speed and identify broken layouts across mobile devices.
            </li>
            <li>
              <strong>Verified Partner Spotlights &amp; Affiliate Links:</strong> To keep our infrastructure 100% free for Maharashtra aspirants, we feature clearly labeled educational partner banners and book store links. Clicking an external partner link will take you to their respective domain under their privacy policy.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-emerald-600 shrink-0" />
            <h2 className="text-lg font-black text-slate-950">
              3. Policy Updates &amp; Grievance Contact
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            If you have any questions regarding our client-side security architecture, data accuracy, or compliance, please reach out directly to our engineering desk at{' '}
            <a
              href="mailto:mpsc.ai.support@gmail.com"
              className="font-extrabold text-amber-700 underline hover:text-amber-800"
            >
              mpsc.ai.support@gmail.com
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}