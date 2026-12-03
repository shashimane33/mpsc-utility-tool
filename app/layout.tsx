import type { Metadata } from 'next';
import { Inter, Mukta } from 'next/font/google';
import './globals.css';
import AppChrome from '@/components/AppChrome';
import Script from 'next/script';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://mpsc.ai'
).replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'MPSC.ai — MPSC Group C Prelims PYQs, Mock Practice & Aspirant Tools',
    template: '%s',
  },
  description:
    'Practice official MPSC Group C Prelims previous year question papers in Exam and Practice modes with bilingual Marathi & English support, official +1.0/-0.25 negative marking, Mistake Notebook, and free aspirant utilities.',
  keywords: [
    'MPSC Prep',
    'MPSC Group C Prelims PYQ',
    'MPSC Group C previous year question papers',
    'MPSC mock test',
    'MPSC practice test Marathi English',
    'MPSC Combine Group C',
    'MPSC cut off',
    'MPSC eligibility calculator',
    'MPSC.ai',
  ],
  applicationName: 'MPSC.ai',
  authors: [{ name: 'MPSC.ai', url: SITE_URL }],
  creator: 'MPSC.ai',
  publisher: 'MPSC.ai',
  openGraph: {
    siteName: 'MPSC.ai',
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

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
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${mukta.variable}`}
    >
      <head>
        {/* Google Tag Manager */}
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='&l='+l?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-5DBK4PB6');
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-slate-50 text-slate-900 overflow-x-clip min-w-[320px]">
        {/* Google Tag Manager (noscript fallback for users with disabled JS) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-5DBK4PB6"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}