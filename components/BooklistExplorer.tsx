'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Award,
  AlertTriangle,
  ExternalLink,
  Search,
  CheckCircle2,
  MessageCircle,
  Send,
  Copy,
  Check,
  Sparkles,
  RotateCcw,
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
  { id: 'languages', label: 'मराठी व इंग्रजी (Mains)' },
  { id: 'pyq', label: 'प्रश्नपत्रिका विश्लेषण (PYQ)' },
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
        setTimeout(() => {
          setOwnedBooks(JSON.parse(saved));
        }, 0);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleOwned = (id: string) => {
    setOwnedBooks((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('mpsc_ai_owned_books', JSON.stringify(next));
      } catch {
        // ignore storage errors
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
        (b, idx) =>
          `${idx + 1}. *${b.subjectName.split(' (')[0]}:* ${b.titleMarathi} — _${b.author}_`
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

  const resetFilters = () => {
    setSelectedExam('all');
    setSelectedSubject('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      {/* ── 0. TOPPER ORIENTATION BANNER & PERSONAL PROGRESS TRACKER ── */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 text-white shadow-xs relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-brand/15 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl min-w-0">
            <div className="inline-flex items-center gap-2 rounded-lg bg-brand/20 border border-brand/40 px-3 py-1 text-xs font-extrabold text-brand">
              <Award className="h-4 w-4 shrink-0" />
              <span>१००% मराठी माध्यम • Toppers Verified Standard List</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white leading-snug">
              “तोडके-मोडके नोट्स वाचण्यापेक्षा, अधिकारी झालेल्यांनी रेफर केलेली हीच मूळ पुस्तके वाचा.”
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              बाजारातील ५० पुस्तकांच्या गर्दीत वेळ आणि पैसे वाया घालवू नका. खालील यादीत फक्त MPSC टॉपर्सनी वापरलेली अचूक प्रमाणित पुस्तके आणि त्यांच्या नवीन आवृत्त्या (Latest Editions) दिल्या आहेत.
            </p>
          </div>

          {/* Reading Progress & Share Box */}
          <div className="flex flex-col gap-3 shrink-0 bg-slate-950/90 border border-slate-800 rounded-xl p-4 sm:min-w-[260px]">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-2.5">
              <span className="text-xs font-extrabold text-slate-200">अभ्यासलेली पुस्तके:</span>
              <span className="rounded-md bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-xs font-black text-emerald-400">
                {ownedBooks.length} / {books.length} पूर्ण
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white transition-colors hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                WhatsApp शेअर
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center rounded-xl bg-sky-600 p-2 text-white transition-colors hover:bg-sky-500"
                title="Telegram वर शेअर करा"
                aria-label="Share Booklist on Telegram"
              >
                <Send className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={handleCopyList}
                className="flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
                title="यादी कॉपी करा"
                aria-label="Copy Booklist Text"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 1. FILTERS & EXAM PILLS WITH LIVE COUNTS (Standardized p-5 sm:p-6) ── */}
      <section
        aria-label="Book Filters"
        className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-center">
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
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-all cursor-pointer min-w-0 ${
                    active
                      ? 'border-brand bg-brand/5 ring-1 ring-brand shadow-2xs'
                      : 'border-slate-200 bg-surface hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm font-black truncate ${
                      active ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    {ex.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-extrabold ${
                      active ? 'bg-brand text-white' : 'bg-slate-200/90 text-ink'
                    }`}
                  >
                    {ex.count} पुस्तके
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-4 relative min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="पुस्तक किंवा लेखक शोधा (उदा. लक्ष्मीकांत, देसले)..."
              className="w-full rounded-xl border border-slate-300 bg-surface pl-10 pr-4 py-2.5 text-xs sm:text-sm font-bold text-ink placeholder:font-medium placeholder:text-muted focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
        </div>

        {/* Subject Filter Pills */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-200">
          {SUBJECT_TABS.map((tab) => {
            const active = selectedSubject === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSubject(tab.id)}
                className={`min-h-[44px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-surface text-muted hover:bg-slate-200/70 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 2. E-COMMERCE BOOKSHELF GRID (Standardized p-5 sm:p-6 & 320px Safe) ── */}
      {filteredBooks.length > 0 ? (
        <section aria-label="Booklist Grid" className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredBooks.map((book) => {
            const isOwned = ownedBooks.includes(book.id);

            return (
              <article
                key={book.id}
                className={`flex flex-col justify-between rounded-2xl border bg-card p-5 sm:p-6 shadow-xs transition-all hover:shadow-md min-w-0 ${
                  isOwned ? 'border-emerald-600/60 bg-emerald-50/10' : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Top Subject & Weightage Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5 mb-4">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-slate-200 px-2.5 py-1 text-xs font-extrabold text-ink">
                      <BookOpen className="h-3.5 w-3.5 text-brand shrink-0" />
                      {book.subjectName}
                    </span>
                    <span className="rounded-lg bg-brand/10 px-2.5 py-1 text-[11px] font-extrabold text-brand">
                      {book.weightage}
                    </span>
                  </div>

                  {/* Book Cover + Core Metadata (320px Responsive Widths) */}
                  <div className="flex gap-3.5 sm:gap-5 min-w-0">
                    <div className="shrink-0">
                      {book.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- supports arbitrary external book cover URLs without remotePatterns
                        <img
                          src={book.coverImageUrl}
                          alt={book.titleMarathi}
                          className="h-[144px] w-[98px] sm:h-[168px] sm:w-[118px] object-cover rounded-lg shadow-sm border border-slate-200"
                        />
                      ) : (
                        <div
                          className={`relative flex h-[144px] w-[98px] sm:h-[168px] sm:w-[118px] flex-col justify-between rounded-r-lg rounded-l-[3px] bg-gradient-to-br ${book.spineColor} p-2.5 text-white shadow-sm border-l-[6px] border-black/30 select-none`}
                        >
                          <span className="rounded bg-black/25 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider self-start">
                            मराठी माध्यम
                          </span>
                          <div className="my-auto">
                            <p className="text-[11px] sm:text-xs font-black leading-snug line-clamp-3">
                              {book.titleMarathi}
                            </p>
                            <p className="mt-1 text-[9px] font-bold text-white/90 line-clamp-2">
                              {book.author.split(' (')[0]}
                            </p>
                          </div>
                          <span className="border-t border-white/20 pt-1 text-[8px] font-extrabold uppercase text-amber-200 truncate">
                            {book.latestEdition}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span className="truncate">{book.priority}</span>
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-ink leading-snug mt-0.5 break-words">
                        {book.titleMarathi}
                      </h3>
                      <p className="text-xs font-semibold text-muted truncate">
                        {book.titleEnglish}
                      </p>

                      <div className="mt-3 space-y-1.5 text-xs">
                        <div className="truncate">
                          <span className="font-bold text-muted">लेखक: </span>
                          <span className="font-extrabold text-ink">{book.author}</span>
                        </div>
                        <div className="truncate">
                          <span className="font-bold text-muted">प्रकाशन: </span>
                          <span className="font-semibold text-ink">{book.publisher}</span>
                        </div>
                        <div className="pt-0.5">
                          <span className="font-bold text-muted">आवृत्ती: </span>
                          <span className="inline-block rounded-md bg-amber-100 border border-amber-300 px-2 py-0.5 font-extrabold text-amber-950 text-[11px]">
                            {book.latestEdition}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Topper Note & Caution Box */}
                  <div className="mt-4 space-y-2.5 rounded-xl bg-surface p-3.5 border border-slate-200 text-xs">
                    <p className="text-ink leading-relaxed font-medium">
                      <strong className="font-extrabold text-ink">टॉपर्सचा अनुभव: </strong>
                      {book.topperNote}
                    </p>
                    <div className="flex items-start gap-2 text-[11px] font-bold text-amber-950 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>खरेदीची टीप:</strong> {book.editionWarning}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Bar with Official Store Logos */}
                <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleOwned(book.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                      isOwned
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-300 bg-surface text-ink hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    {isOwned ? 'अभ्यासले ✓' : 'अभ्यासले का?'}
                  </button>

                  <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                    {/* Flipkart Button with SVG Logo */}
                    <a
                      href={book.flipkartUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-surface px-3 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-slate-100"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="#2874F0"
                        aria-hidden="true"
                      >
                        <path d="M19.5 3h-15A1.5 1.5 0 003 4.5v15A1.5 1.5 0 004.5 21h15a1.5 1.5 0 001.5-1.5v-15A1.5 1.5 0 0019.5 3zm-7.9 14.2h-2.3V9.8h2.3v7.4zm5.1-4.8h-2.3v-2.6h2.3v2.6zm0-4.8h-2.3V7.2h2.3v2.4z" />
                      </svg>
                      Flipkart
                      <ExternalLink className="h-3 w-3 text-muted shrink-0" />
                    </a>

                    {/* Amazon Button with SVG Logo */}
                    <a
                      href={book.amazonUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF9900] px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-2xs transition-colors hover:bg-[#fa8b00]"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="#111"
                        aria-hidden="true"
                      >
                        <path d="M0 0h24v24H0V0z" fill="none" />
                        <path d="M15.93 17.09c-1.34 1.01-3.26 1.56-5.26 1.56-3.23 0-6.19-1.28-8.39-3.37-.3-.29-.04-.76.38-.63 2.15.69 4.67.97 7.22.78 2.17-.16 4.31-.79 5.8-1.92.35-.27.81.08.25.58zm3.32-3.14c-.39-.62-2.35-.45-3.29-.21-.36.09-.43-.3-.12-.55 1.41-1.12 3.73-.83 4.14-.3.41.53-.19 2.91-1.63 4.14-.3.26-.6.1-.44-.24.37-.8 1.15-2.48.34-3.04z" />
                      </svg>
                      Amazon
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        /* Informative Empty State when Search/Filters match 0 books */
        <div className="rounded-2xl border border-slate-200 bg-card p-8 text-center shadow-xs">
          <p className="text-base font-extrabold text-ink">
            तुमच्या शोधाशी जुळणारे कोणतेही पुस्तक सापडले नाही.
          </p>
          <p className="mt-1 text-xs sm:text-sm font-medium text-muted">
            कृपया वेगळा विषय निवडा किंवा खालील बटणावर क्लिक करून सर्व प्रमाणित पुस्तके पहा.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-brand/90 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            सर्व १४ पुस्तके पुन्हा पहा
          </button>
        </div>
      )}
    </div>
  );
}