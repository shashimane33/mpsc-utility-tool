// app/photo-resizer/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { Crop, ShieldCheck } from 'lucide-react';
import PhotoResizerClient from '@/components/PhotoResizerClient';

export const metadata: Metadata = {
  title: 'MPSC Photo & Signature Resizer (20–50 KB) | mpsconline.gov.in Tool',
  description:
    'Crop and compress MPSC & UPSC passport photos (20–50 KB, 3.5×4.5 cm) and signatures (10–20 KB) in 1 click. 100% private client-side browser processing.',
  alternates: {
    canonical: 'https://mpsc.ai/photo-resizer',
  },
  openGraph: {
    title: 'MPSC Photo & Signature Resizer (20–50 KB) | MPSC.ai',
    description:
      'Instant client-side photo and signature compression built for mpsconline.gov.in and UPSC application portals.',
    url: 'https://mpsc.ai/photo-resizer',
    siteName: 'MPSC.ai',
    type: 'website',
  },
};

export default function PhotoResizerPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'MPSC Photo and Signature Resizer',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web Browser',
    url: 'https://mpsc.ai/photo-resizer',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Standardized Enterprise Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-brand shadow-2xs mt-0.5">
            <Crop className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Photo &amp; Signature Resizer (फोटो व स्वाक्षरी रिसायझर)
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-3xl leading-relaxed">
              Crop and compress passport photos (20–50 KB) and signatures (10–20 KB) to exact mpsconline.gov.in and UPSC portal pixel specifications.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-card px-4 py-2.5 shadow-2xs shrink-0">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              100% Private
            </span>
            <span className="text-xs font-extrabold text-ink">
              Processed Locally in Browser
            </span>
          </div>
        </div>
      </header>

      <PhotoResizerClient />
    </main>
  );
}