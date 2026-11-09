// app/mpsc-booklist/page.tsx
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookMarked, ShieldCheck, BarChart3, FileText, Crop, ArrowUpRight } from 'lucide-react';
import BooklistExplorerClient from '@/components/BooklistExplorerClient';
import rawBooks from '@/data/mpscBooklist.json';

export const metadata: Metadata = {
  title: 'MPSC Toppers Booklist in Marathi (2026) | राज्यसेवा व कम्बाईन पुस्तकांची यादी',
  description:
    'अधिकारी झालेले विद्यार्थी नेमकी कोणती पुस्तके वाचतात? MPSC राज्यसेवा (DC, DySP) आणि कम्बाईन गट-ब/क (PSI, STI, ASO) साठी १००% टॉपर्सनी वापरलेली प्रमाणित मराठी संदर्भ पुस्तकांची यादी.',
  alternates: {
    canonical: 'https://mpsc.ai/mpsc-booklist',
  },
  openGraph: {
    title: 'MPSC Toppers Booklist in Marathi | अधिकारी वाचतात तीच प्रमाणित पुस्तके',
    description:
      'एम. लक्ष्मीकांत, रंजन कोळंबे, किरण देसले, ए. बी. सवदी, सचिन भस्के आणि मो. रा. वाळिंबे यांच्या नवीन सुधारित आवृत्त्यांची संपूर्ण यादी.',
    url: 'https://mpsc.ai/mpsc-booklist',
    siteName: 'MPSC.ai',
    type: 'website',
  },
};

export default function MpscBooklistPage() {
  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'MPSC Toppers Standard Marathi Booklist (Rajyaseva & Combined Group B/C)',
    description:
      'Curated list of standard Marathi medium reference books recommended by MPSC State Services and Combined exam toppers.',
    numberOfItems: rawBooks.length,
    itemListElement: rawBooks.map((book, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Book',
        name: `${book.titleMarathi} (${book.titleEnglish})`,
        author: {
          '@type': 'Person',
          name: book.author,
        },
        publisher: {
          '@type': 'Organization',
          name: book.publisher,
        },
        inLanguage: 'mr',
        bookEdition: book.latestEdition,
      },
    })),
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'MPSC राज्यसेवा आणि कम्बाईन परीक्षेसाठी कोणती मराठी पुस्तके सर्वात महत्त्वाची आहेत?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'राज्यशास्त्रासाठी एम. लक्ष्मीकांत (के सागर अनुवाद) किंवा डॉ. रंजन कोळंबे, अर्थशास्त्रासाठी डॉ. किरण देसले (भाग १), महाराष्ट्राच्या भूगोलासाठी ए. बी. सवदी, इतिहासासाठी डॉ. अनिल कठारे व समाधान महाजन, आणि सामान्य विज्ञानासाठी डॉ. सचिन भस्के यांची पुस्तके सर्व MPSC टॉपर्स वापरतात.',
        },
      },
      {
        '@type': 'Question',
        name: 'MPSC साठी स्टेट बोर्डाची पुस्तके वाचणे गरजेचे आहे का?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'होय. संदर्भ पुस्तके वाचण्यापूर्वी इयत्ता ६ वी ते १२ वी ची जुनी व नवीन महाराष्ट्र स्टेट बोर्डाची (विशेषतः इतिहास, भूगोल आणि सामान्य विज्ञान) पुस्तके वाचल्यास पाया भक्कम होतो.',
        },
      },
    ],
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Standardized Enterprise Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-brand shadow-2xs mt-0.5">
            <BookMarked className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Toppers Booklist (अधिकारी झालेले विद्यार्थी वाचतात तीच पुस्तके)
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-3xl leading-relaxed">
              राज्यसेवा (DC, DySP, तहसीलदार) आणि कम्बाईन गट-ब व क (PSI, STI, ASO, लिपिक) परीक्षेसाठी १००% टॉपर्सनी शिफारस केलेली प्रमाणित मराठी संदर्भ पुस्तके आणि त्यांच्या लेटेस्ट आवृत्त्या.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-card px-4 py-2.5 shadow-2xs shrink-0">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              Medium &amp; Edition
            </span>
            <span className="text-xs font-extrabold text-ink">
              100% मराठी माध्यम • Latest Editions
            </span>
          </div>
        </div>
      </header>

      {/* Interactive Booklist Client Engine */}
      <div className="min-h-[680px]">
        <BooklistExplorerClient />
      </div>

      {/* SEO & Study Strategy Footer Section (Marathi + English Keywords) */}
      <section
        aria-labelledby="booklist-strategy-heading"
        className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs space-y-4"
      >
        <h2
          id="booklist-strategy-heading"
          className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-ink"
        >
          MPSC पुस्तकांची निवड आणि वाचण्याची ३-स्टेप टॉपर स्ट्रॅटेजी (Study Strategy)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs sm:text-sm text-muted leading-relaxed">
          <div className="rounded-xl bg-surface p-5 border border-slate-200">
            <h3 className="text-ink font-extrabold mb-1.5">
              १. आधी स्टेट बोर्ड + PYQ विश्लेषण (पायाभरणी)
            </h3>
            <p>
              कोणतेही मोठे संदर्भ पुस्तक घेण्यापूर्वी मागील वर्षीच्या प्रश्नपत्रिकांचे विश्लेषण (Lokseva 21000+) आणि ८ वी ते ११ वी ची महाराष्ट्र स्टेट बोर्ड पुस्तके वाचा. यामुळे आयोगाला नेमके काय अपेक्षित आहे हे कळते.
            </p>
          </div>
          <div className="rounded-xl bg-surface p-5 border border-slate-200">
            <h3 className="text-ink font-extrabold mb-1.5">
              २. एका विषयासाठी एकच प्रमाणित पुस्तक (One Subject, One Book)
            </h3>
            <p>
              राज्यशास्त्रासाठी लक्ष्मीकांत किंवा कोळंबे, अर्थशास्त्रासाठी किरण देसले, भूगोलासाठी सवदी आणि विज्ञानासाठी सचिन भस्के—प्रत्येक विषयाचे एकच मुख्य पुस्तक ठरवा आणि त्याची किमान ५ वेळा उजळणी (Revision) करा.
            </p>
          </div>
          <div className="rounded-xl bg-surface p-5 border border-slate-200">
            <h3 className="text-ink font-extrabold mb-1.5">
              ३. जुन्या आवृत्त्या (Old Editions) टाळा
            </h3>
            <p>
              अर्थशास्त्र, राज्यघटना आणि भूगोल या विषयांमध्ये दरवर्षी नवीन आकडेवारी व घटनादुरुस्त्या जोडल्या जातात. त्यामुळे खरेदी करताना नेहमी नवीन सुधारित आवृत्तीच (Latest Edition) तपासून घ्या.
            </p>
          </div>
        </div>
      </section>

      {/* Contextual SEO Internal Link Mesh */}
      <section
        aria-label="Related MPSC Utilities"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <Link
          href="/mpsc-cut-offs"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <BarChart3 className="h-3.5 w-3.5 text-brand" />
                Cut-Off Trends
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              मागील ४ वर्षांचा MPSC कट-ऑफ आणि जागांचा ट्रेंड
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              Check category-wise Prelims &amp; Mains qualifying marks paired with total vacancies.
            </p>
          </div>
        </Link>

        <Link
          href="/omr-generator"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <FileText className="h-3.5 w-3.5 text-brand" />
                Mock Test OMR
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              सरावासाठी A4 MPSC OMR शीट डाउनलोड करा
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              Print clean 50, 80, or 100-question OMR answer sheets for timed offline PYQ practice.
            </p>
          </div>
        </Link>

        <Link
          href="/photo-resizer"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink">
                <Crop className="h-3.5 w-3.5 text-brand" />
                Portal Utility
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-ink">
              MPSC प्रोफाईल फोटो व स्वाक्षरी रिसायझर
            </h3>
            <p className="mt-1 text-xs font-medium text-muted leading-relaxed">
              Format your passport photo (20–50 KB) and signature (10–20 KB) for mpsconline.gov.in.
            </p>
          </div>
        </Link>
      </section>
    </main>
  );
}