'use client';

import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';
import { FeedbackProvider } from '@/components/feedback/FeedbackContext';

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAttemptRoute = pathname?.startsWith('/prep/attempts/');
  if (isAttemptRoute) {
    return (
      <FeedbackProvider>
        <main className="min-h-screen">{children}</main>
      </FeedbackProvider>
    );
  }
  return (
    <FeedbackProvider>
      <Navbar />
      <main className="min-h-screen">{children}</main>
      <Footer />
    </FeedbackProvider>
  );
}
