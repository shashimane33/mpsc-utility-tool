import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MPSC Cut-Off Explorer — Historical Category & Post-Wise Data',
  description: 'Analyze official MPSC Prelims and Mains cut-off trends across Open, OBC, EWS, SC, ST, and Female reservation categories.',
  openGraph: {
    title: 'MPSC Historical Cut-Off Analyzer',
    description: 'Interactive category-wise and exam-wise MPSC cut-off database.',
    url: 'https://mpsc.ai/mpsc-cut-offs',
    type: 'website',
  },
  alternates: { canonical: 'https://mpsc.ai/mpsc-cut-offs' },
};

export default function CutoffsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}