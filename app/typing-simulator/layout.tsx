import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MPSC Clerk Typing Skill Test Simulator — Marathi (Remington) & English',
  description: 'Practice MPSC Group C Clerk-Typist and Tax Assistant skill tests online. Exact exam-mode keystroke calculation, 30/40 WPM targets, and Remington Marathi support.',
  openGraph: {
    title: 'MPSC Typing Skill Test Simulator (Marathi & English)',
    description: 'Real-time MPSC typing test interface with strict commission error rules and Remington GAIL/Krutidev mapping.',
    url: 'https://mpsc.ai/typing-simulator',
    type: 'website',
  },
  alternates: { canonical: 'https://mpsc.ai/typing-simulator' },
};

export default function TypingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}