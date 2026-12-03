// app/photo-resizer/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { UtilityPageHeader } from '@/components/UtilityPageHeader';
import PhotoResizerClient from '@/components/PhotoResizer';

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
    <div className="bg-blueprint-light min-h-screen">
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <UtilityPageHeader
          title="MPSC Photo & Signature Resizer (फोटो व स्वाक्षरी रिसायझर)"
          subtitle="Crop and compress passport photos (20–50 KB) and signatures (10–20 KB) to exact mpsconline.gov.in and UPSC portal pixel specifications."
          badge="100% Browser-Local"
          badgeVariant="local"
          titleClassName="font-devanagari"
        />

        <PhotoResizerClient />
      </main>
    </div>
  );
}