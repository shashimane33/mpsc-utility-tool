// app/omr-generator/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import { UtilityPageHeader } from '@/components/UtilityPageHeader';
import OmrGenerator from '@/components/OmrGenerator';
import ToolLinkMesh from '@/components/ToolLinkMesh';
import AdSpace from '@/components/AdSpace';

export const metadata: Metadata = {
  title: 'MPSC OMR Sheet PDF Generator — Printable 50, 80 & 100 Question A4 Sheets',
  description:
    'Generate and download official-pattern MPSC practice OMR answer sheets in crisp 300-DPI vector A4 PDF format with 7-digit roll grids and negative marking evaluation blocks.',
  alternates: {
    canonical: 'https://mpsc.ai/omr-generator',
  },
};

export default function OmrGeneratorPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'MPSC Printable A4 OMR Answer Sheet Generator',
    description:
      'Generate custom 50, 80, and 100 question A4 OMR sheets structured for MPSC Rajyaseva and Combined exams.',
    url: 'https://mpsc.ai/omr-generator',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
  };

  return (
    <div className="bg-blueprint-light min-h-screen">
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <UtilityPageHeader
          title="MPSC Printable OMR Answer Sheet Generator (सराव OMR शीट)"
          subtitle="Generate clean A4 practice OMR sheets with official 5-question block geometry, 7-digit roll grids, and evaluation footers."
          badge="100% Browser-Local"
          badgeVariant="local"
          titleClassName="font-devanagari"
        />

        <OmrGenerator />
        <ToolLinkMesh currentPath="/omr-generator" />
        <AdSpace />
      </main>
    </div>
  );
}