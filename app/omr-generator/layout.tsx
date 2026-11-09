
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MPSC OMR Sheet PDF Generator — Custom 100 & 200 Question Printable OMR',
  description: 'Generate and download official-pattern MPSC practice OMR sheets in A4 PDF format. Supports negative marking ratios and custom question counts.',
  openGraph: {
    title: 'Free MPSC Practice OMR Sheet PDF Generator',
    description: 'Print custom A4 OMR sheets tailored for MPSC Prelims and Combine offline mock practice.',
    url: 'https://mpsc.ai/omr-generator',
    type: 'website',
  },
  alternates: { canonical: 'https://mpsc.ai/omr-generator' },
};

export default function OmrLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}