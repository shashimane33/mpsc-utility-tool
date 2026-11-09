import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MPSC Booklist (2026) — Standard Reference Books for Prelims & Mains',
  description: 'Curated, topper-verified MPSC State Service (Rajyaseva) and Combine Group B/C booklist in Marathi & English. Filter by subject, exam stage, and author.',
  openGraph: {
    title: 'Complete MPSC Booklist — Prelims & Mains Reference Guide',
    description: 'Stop hoarding PDFs. Filter the exact standard books required to clear MPSC Rajyaseva and Combine exams.',
    url: 'https://mpsc.ai/mpsc-booklist',
    type: 'website',
  },
  alternates: { canonical: 'https://mpsc.ai/mpsc-booklist' },
};

export default function BooklistLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}