// app/eligibility-calculator/layout.tsx
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'MPSC Age & Eligibility Calculator (2026–2027) – Rajyaseva, PSI, Group B & C | MPSC.ai',
  description:
    'Check your exact MPSC age eligibility across State Services (Rajyaseva), PSI, ASO, STI, Group C Clerk-Typist, and Engineering exams with category & domicile relaxations.',
  alternates: {
    canonical: 'https://mpsc.ai/eligibility-calculator',
  },
  openGraph: {
    title: 'MPSC Age & Eligibility Calculator | MPSC.ai',
    description:
      'Instant Maharashtra Public Service Commission age limit, category relaxation, and qualification checker for Rajyaseva, Group B, and Group C.',
    url: 'https://mpsc.ai/eligibility-calculator',
    siteName: 'MPSC.ai',
    type: 'website',
  },
};

export default function EligibilityLayout({ children }: { children: ReactNode }) {
  return children;
}
