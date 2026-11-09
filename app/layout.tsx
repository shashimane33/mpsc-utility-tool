import { Inter, Mukta } from 'next/font/google';
import './globals.css';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const mukta = Mukta({
  weight: ['400', '500', '600', '700'],
  subsets: ['devanagari', 'latin'],
  variable: '--font-mukta',
  display: 'swap',
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mukta.variable}`}>
      <body className="font-sans antialiased bg-slate-50 text-slate-900 overflow-x-hidden min-w-[320px]">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}