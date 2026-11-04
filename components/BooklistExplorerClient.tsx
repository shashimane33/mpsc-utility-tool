'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Award,
  AlertTriangle,
  ExternalLink,
  Search,
  CheckCircle2,
  Share2,
  MessageCircle,
  Send,
  Copy,
  Check,
  Sparkles,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import rawBooks from '@/data/mpscBooklist.json';

export interface BookItem {
  id: string;
  subjectId: string;
  subjectName: string;
  titleMarathi: string;
  titleEnglish: string;
  author: string;
  publisher: string;
  latestEdition: string;
  exams: string[];
  priority: string;
  spineColor: string;
  weightage: string;
  topperNote: string;
  editionWarning: string;
  coverImageUrl?: string;
  amazonUrl: string;
  flipkartUrl: string;
}

const books = rawBooks as BookItem[];

const SUBJECT_TABS = [
  { id: 'all', label: 'सर्व विषय (All)' },
  { id: 'polity', label: 'राज्यशास्त्र (Polity)' },
  { id: 'economics', label: 'अर्थशास्त्र (Economics)' },
  { id: 'history', label: 'इतिहास (History)' },
  { id: 'geography', label: 'भूगोल (Geography)' },
  { id: 'science', label: 'सामान्य विज्ञान (Science)' },
  { id: 'languages', label: 'भाषा व व्याकरण (Languages)' },
  { id: 'pyq', label: 'प्रश्नपत्रिका (PYQ)' },
];

export default function BooklistExplorerClient() {
  const [selectedExam, setSelectedExam] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [ownedBooks, setOwnedBooks] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mpsc_ai_owned_books');
      if (saved) {
      // Defers the execution safely outside the synchronous render execution chain
      setTimeout(() => {
        setOwnedBooks(JSON.parse(saved));
      }, 0);
    }
    } catch {
      // ignore
    }
  }, []);

  const toggleOwned = (id: string) => {
    setOwnedBooks((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('mpsc_ai_owned_books', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Compute counts for exam filter pills dynamically
  const counts = useMemo(() => {
    const all = books.length;
    const rajyaseva = books.filter((b) => b.exams.includes('rajyaseva')).length;
    const combine = books.filter((b) => b.exams.includes('combine')).length;
    return { all, rajyaseva, combine };
  }, []);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      const matchesExam = selectedExam === 'all' || b.exams.includes(selectedExam);
      const matchesSubject = selectedSubject === 'all' || b.subjectId === selectedSubject;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        b.titleMarathi.toLowerCase().includes(q) ||
        b.titleEnglish.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.subjectName.toLowerCase().includes(q);
      return matchesExam && matchesSubject && matchesSearch;
    });
  }, [selectedExam, selectedSubject, searchQuery]);

  const shareText = useMemo(() => {
    const lines = [
      `📚 *MPSC टॉपर्सची प्रमाणित मराठी पुस्तकांची यादी*`,
      `("तोडके-मोडके नोट्स वाचण्यापेक्षा, अधिकारी झालेल्यांनी रेफर केलेली हीच मूळ पुस्तके वाचा.")`,
      ``,
      ...filteredBooks.slice(0, 8).map(
        (b, idx) => `${idx + 1}. *${b.subjectName.split(' (')[0]}:* ${b.titleMarathi} — _${b.author}_`
      ),
      ``,
      `नवीन सुधारित आवृत्त्या आणि संपूर्ण यादी पहा: https://mpsc.ai/mpsc-booklist`,
    ];
    return lines.join('\n');
  }, [filteredBooks]);

  const handleCopyList = async () => {
    await navigator.clipboard.writeText(shareText.replace(/\*/g, '').replace(/_/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    'https://mpsc.ai/mpsc-booklist'
  )}&text=${encodeURIComponent(shareText.replace(/\*/g, ''))}`;

  return (
    <div className="space-y-6">
      {/* ── 0. HERO BANNER WITH SLICK HOOK ── */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 text-white shadow-md relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-brand/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-lg bg-brand/20 border border-brand/40 px-3 py-1 text-xs font-extrabold text-brand">
              <Award className="h-4 w-4" />
              <span>१००% मराठी माध्यम • Toppers Verified Standard List</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white leading-snug">
              “तोडके-मोडके नोट्स वाचण्यापेक्षा, अधिकारी झालेल्यांनी रेफर केलेली हीच मूळ पुस्तके वाचा.”
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              MPSC च्या तयारीसाठी बाजारातील ५० पुस्तकांच्या गर्दीत वेळ वाया घालवू नका. येथे फक्त टॉपर्सनी वापरलेली अचूक प्रमाणित पुस्तके आणि त्यांच्या नवीन आवृत्त्या दिल्या आहेत.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 bg-slate-950/80 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-300">अभ्यासलेली पुस्तके:</span>
              <span className="rounded-md bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 font-mono text-xs font-black text-emerald-400">
                {ownedBooks.length} / {books.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white transition-colors hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp वर शेअर
              </a>
              <button
                type="button"
                onClick={handleCopyList}
                className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
                title="Copy List"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 1. FILTERS & EXAM PILLS WITH LIVE COUNTS ── */}
      <section aria-label="Book Filters" className="rounded-2xl border border-slate-200 bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'all', label: 'सर्व परीक्षा (All)', count: counts.all },
              { id: 'rajyaseva', label: 'राज्यसेवा (Rajyaseva)', count: counts.rajyaseva },
              { id: 'combine', label: 'कम्बाईन (Combine)', count: counts.combine },
            ].map((ex) => {
              const active = selectedExam === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExam(ex.id)}
                  className={`flex items-center justify-between rounded-xl border p-3 transition-all cursor-pointer ${
                    active ? 'border-brand bg-brand/5 ring-1 ring-brand shadow-2xs' : 'border-slate-200 bg-surface hover:border-slate-300'
                  }`}
                >
                  <span className={`text-xs sm:text-sm font-black ${active ? 'text-brand' : 'text-ink'}`}>
                    {ex.label}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-extrabold ${active ? 'bg-brand text-white' : 'bg-slate-200 text-muted'}`}>
                    {ex.count} पुस्तके
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="पुस्तक किंवा लेखक शोधा (उदा. लक्ष्मीकांत)..."
              className="w-full rounded-xl border border-slate-200 bg-surface pl-10 pr-4 py-3 text-xs sm:text-sm font-semibold text-ink placeholder:text-muted/70 focus:border-brand focus:bg-card focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-slate-100">
          {SUBJECT_TABS.map((tab) => {
            const active = selectedSubject === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSubject(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                  active ? 'bg-ink text-white shadow-2xs' : 'bg-surface text-muted hover:bg-slate-200/70 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 2. E-COMMERCE BOOKSHELF GRID WITH BRAND LOGOS ── */}
      <section aria-label="Booklist Grid" className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filteredBooks.map((book) => {
          const isOwned = ownedBooks.includes(book.id);

          return (
            <article
              key={book.id}
              className={`flex flex-col justify-between rounded-2xl border bg-card p-4 sm:p-5 shadow-xs transition-all hover:shadow-md ${
                isOwned ? 'border-emerald-500/60 bg-emerald-50/10' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-brand/10 px-2.5 py-1 text-xs font-extrabold text-brand">
                    <BookOpen className="h-3.5 w-3.5" />
                    {book.subjectName}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-ink border border-slate-200/80">
                    {book.weightage}
                  </span>
                </div>

                <div className="flex gap-4 sm:gap-5">
                  <div className="shrink-0">
                    {book.coverImageUrl ? (
                      <img src={book.coverImageUrl} alt={book.titleMarathi} className="h-[168px] w-[118px] object-cover rounded-md shadow-md border border-slate-200" />
                    ) : (
                      <div className={`relative flex h-[168px] w-[118px] flex-col justify-between rounded-r-lg rounded-l-[3px] bg-gradient-to-br ${book.spineColor} p-2.5 text-white shadow-md border-l-[6px] border-black/30 select-none`}>
                        <span className="rounded bg-black/25 px-1 py-0.5 text-[8px] font-black uppercase tracking-wider self-start">
                          मराठी
                        </span>
                        <div className="my-auto">
                          <p className="text-xs font-black leading-snug line-clamp-3">{book.titleMarathi}</p>
                          <p className="mt-1 text-[9px] font-bold text-white/85 line-clamp-2">{book.author.split(' (')[0]}</p>
                        </div>
                        <span className="border-t border-white/20 pt-1 text-[8px] font-extrabold uppercase text-amber-200 truncate">
                          {book.latestEdition}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700">
                      <Sparkles className="h-3 w-3" />
                      {book.priority}
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-ink leading-snug mt-0.5">
                      {book.titleMarathi}
                    </h3>
                    <p className="text-xs font-semibold text-muted">{book.titleEnglish}</p>

                    <div className="mt-2.5 space-y-1 text-xs">
                      <div>
                        <span className="font-bold text-muted">लेखक: </span>
                        <span className="font-extrabold text-ink">{book.author}</span>
                      </div>
                      <div>
                        <span className="font-bold text-muted">प्रकाशन: </span>
                        <span className="font-semibold text-ink">{book.publisher}</span>
                      </div>
                      <div>
                        <span className="font-bold text-muted">आवृत्ती: </span>
                        <span className="inline-block rounded bg-amber-100/80 border border-amber-300 px-1.5 py-0.5 font-extrabold text-amber-950 text-[11px]">
                          {book.latestEdition}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 rounded-xl bg-surface p-3 border border-slate-200/80 text-xs">
                  <p className="text-ink leading-relaxed">
                    <strong className="font-extrabold text-brand">टॉपर्सचा अनुभव: </strong>
                    {book.topperNote}
                  </p>
                  <div className="flex items-start gap-1.5 text-[11px] font-semibold text-amber-900 bg-amber-50/90 px-2.5 py-1.5 rounded-lg border border-amber-200/80">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span><strong>खरेदीची टीप:</strong> {book.editionWarning}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Action Bar with Official Store Logos */}
              <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleOwned(book.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    isOwned ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-surface text-muted hover:text-ink'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isOwned ? 'अभ्यासले ✓' : 'अभ्यासले आहे का?'}
                </button>

                <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                  {/* Flipkart Button with SVG Logo */}
                  <a
                    href={book.flipkartUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-surface px-3 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-slate-100"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="#2874F0">
                      <path d="M19.5 3h-15A1.5 1.5 0 003 4.5v15A1.5 1.5 0 004.5 21h15a1.5 1.5 0 001.5-1.5v-15A1.5 1.5 0 0019.5 3zm-7.9 14.2h-2.3V9.8h2.3v7.4zm5.1-4.8h-2.3v-2.6h2.3v2.6zm0-4.8h-2.3V7.2h2.3v2.4z"/>
                    </svg>
                    Flipkart
                    <ExternalLink className="h-3 w-3 text-muted" />
                  </a>

                  {/* Amazon Button with SVG Logo */}
                  <a
                    href={book.amazonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF9900] px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-2xs transition-colors hover:bg-[#fa8b00]"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="#111">
                      <path d="M0 0h24v24H0V0z" fill="none"/>
                      <path d="M15.93 17.09c-1.34 1.01-3.26 1.56-5.26 1.56-3.23 0-6.19-1.28-8.39-3.37-.3-.29-.04-.76.38-.63 2.15.69 4.67.97 7.22.78 2.17-.16 4.31-.79 5.8-1.92.35-.27.81.08.25.58zm3.32-3.14c-.39-.62-2.35-.45-3.29-.21-.36.09-.43-.3-.12-.55 1.41-1.12 3.73-.83 4.14-.3.41.53-.19 2.91-1.63 4.14-.3.26-.6.1-.44-.24.37-.8 1.15-2.48.34-3.04z"/>
                    </svg>
                    Amazon
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* ── 3. CROSS-TOOL BRIDGES ── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-card p-5 shadow-2xs">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">पुढील पायरी</span>
            <h4 className="text-sm sm:text-base font-extrabold text-ink mt-0.5">मागील ४ वर्षांचा MPSC कट-ऑफ ट्रेंड पहा</h4>
          </div>
          <Link href="/mpsc-cut-offs" className="inline-flex items-center gap-1 rounded-xl bg-ink px-3.5 py-2.5 text-xs font-extrabold text-white shrink-0 hover:bg-ink/90">
            Cut-Offs पहा <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-brand/30 bg-brand/[0.04] p-5 shadow-2xs">
          <div className="flex items-start gap-3">
            <FileText className="h-5 w-5 text-brand shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">मोफत युटिलिटी</span>
              <h4 className="text-sm sm:text-base font-extrabold text-ink mt-0.5">सरावासाठी MPSC OMR शीट डाउनलोड करा</h4>
            </div>
          </div>
          <Link href="/omr-generator" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-2.5 text-xs font-extrabold text-white shrink-0 hover:bg-brand/90">
            OMR PDF <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}