'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  TrendingDown,
  TrendingUp,
  Minus,
  Share2,
  Copy,
  Check,
  Briefcase,
  Filter,
  Search,
  FileText,
  ArrowUpRight,
  Layers,
  Info,
  Send,
  MessageCircle,
  Compass,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import rawData from '@/data/historicalCutoffs.json';

export interface CutoffEntry {
  category: string;
  subCategory: string;
  marks: number | null;
}

export interface CycleData {
  year: number;
  advtNo: string;
  vacancies: number;
  status: string;
  cutoffs: CutoffEntry[];
}

export interface PostData {
  postId: string;
  postName: string;
  shortCode: string;
  cycles: CycleData[];
}

export interface StreamData {
  streamId: string;
  streamName: string;
  shortName: string;
  stage: string;
  maxMarks: number;
  negativeMarking: string;
  posts: PostData[];
}

const streams = rawData as StreamData[];

export default function CutoffExplorerClient() {
  const [selectedStreamId, setSelectedStreamId] = useState<string>(streams[0].streamId);
  const currentStream = useMemo(
    () => streams.find((s) => s.streamId === selectedStreamId) || streams[0],
    [selectedStreamId]
  );

  const [selectedPostId, setSelectedPostId] = useState<string>(streams[0].posts[0].postId);
  const currentPost = useMemo(
    () => currentStream.posts.find((p) => p.postId === selectedPostId) || currentStream.posts[0],
    [currentStream, selectedPostId]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('OPEN');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('General');
  const [activeTableYear, setActiveTableYear] = useState<number>(currentPost.cycles[0].year);
  const [tableSearch, setTableSearch] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Sync Post and Year when Stream changes
  const handleStreamChange = (newStreamId: string) => {
    setSelectedStreamId(newStreamId);
    const nextStream = streams.find((s) => s.streamId === newStreamId) || streams[0];
    const nextPost = nextStream.posts[0];
    setSelectedPostId(nextPost.postId);
    setActiveTableYear(nextPost.cycles[0].year);
    setSelectedCategory('OPEN');
    setSelectedSubCategory('General');
  };

  const handlePostChange = (newPostId: string) => {
    setSelectedPostId(newPostId);
    const nextPost =
      currentStream.posts.find((p) => p.postId === newPostId) || currentStream.posts[0];
    setActiveTableYear(nextPost.cycles[0].year);
  };

  // Available Categories across all cycles of current post
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    currentPost.cycles.forEach((c) => c.cutoffs.forEach((item) => set.add(item.category)));
    return Array.from(set);
  }, [currentPost]);

  // Available Sub-Categories for the selected Category
  const availableSubCategories = useMemo(() => {
    const set = new Set<string>();
    currentPost.cycles.forEach((c) =>
      c.cutoffs
        .filter((item) => item.category === selectedCategory)
        .forEach((item) => set.add(item.subCategory))
    );
    const list = Array.from(set);
    return list.length > 0 ? list : ['General'];
  }, [currentPost, selectedCategory]);

  const activeSubCategory = availableSubCategories.includes(selectedSubCategory)
    ? selectedSubCategory
    : availableSubCategories[0];

  // Build Multi-Year Trend Series for Selected Category + Sub-Category
  const trendSeries = useMemo(() => {
    return currentPost.cycles.map((cycle, index) => {
      const match = cycle.cutoffs.find(
        (c) => c.category === selectedCategory && c.subCategory === activeSubCategory
      );
      const prevCycle = currentPost.cycles[index + 1];
      const prevMatch = prevCycle?.cutoffs.find(
        (c) => c.category === selectedCategory && c.subCategory === activeSubCategory
      );

      const marks = match?.marks ?? null;
      const prevMarks = prevMatch?.marks ?? null;
      const delta =
        marks !== null && prevMarks !== null ? Number((marks - prevMarks).toFixed(2)) : null;

      return {
        year: cycle.year,
        advtNo: cycle.advtNo,
        vacancies: cycle.vacancies,
        marks,
        delta,
      };
    });
  }, [currentPost, selectedCategory, activeSubCategory]);

  // Detect Category Parity in Latest Cycle
  const latestCycle = currentPost.cycles[0];
  const latestMarkForSelection = trendSeries[0]?.marks;
  const matchingParityCategories = useMemo(() => {
    if (latestMarkForSelection === null || latestMarkForSelection === undefined) return [];
    return latestCycle.cutoffs
      .filter(
        (c) =>
          c.subCategory === activeSubCategory &&
          c.marks === latestMarkForSelection &&
          c.category !== selectedCategory
      )
      .map((c) => c.category);
  }, [latestCycle, latestMarkForSelection, activeSubCategory, selectedCategory]);

  // Build Viral Shareable Text Card
  const shareText = useMemo(() => {
    const lines = [
      `📊 *${currentStream.shortName} (${currentPost.shortCode}) Cut-Off Trend*`,
      `प्रवर्ग / Category: *${selectedCategory} (${activeSubCategory})* | Out of ${currentStream.maxMarks} Marks`,
      ``,
      ...trendSeries.map((item) => {
        const scoreStr = item.marks !== null ? `${item.marks.toFixed(2)}` : 'N/A';
        const pctStr =
          item.marks !== null
            ? ` (${((item.marks / currentStream.maxMarks) * 100).toFixed(1)}%)`
            : '';
        return `• *${item.year}:* ${scoreStr}${pctStr} — _${item.vacancies} जागा (Posts)_`;
      }),
      ``,
      `MPSC मागील कट-ऑफ आणि जागांचा ट्रेंड पहा: https://mpsc.ai/mpsc-cut-offs`,
    ];
    return lines.join('\n');
  }, [currentStream, currentPost, selectedCategory, activeSubCategory, trendSeries]);

  const handleCopyShareCard = async () => {
    await navigator.clipboard.writeText(shareText.replace(/\*/g, '').replace(/_/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    const cleanText = shareText.replace(/\*/g, '').replace(/_/g, '');
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${currentStream.shortName} Cut-Off Trend`,
          text: cleanText,
          url: 'https://mpsc.ai/mpsc-cut-offs',
        });
        return;
      } catch {
        // Fallback to copy if user cancels
      }
    }
    handleCopyShareCard();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    'https://mpsc.ai/mpsc-cut-offs'
  )}&text=${encodeURIComponent(shareText.replace(/\*/g, ''))}`;

  // Full Category Table Filtering for Selected Year
  const activeCycleForTable =
    currentPost.cycles.find((c) => c.year === activeTableYear) || currentPost.cycles[0];

  const filteredTableRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return activeCycleForTable.cutoffs;
    return activeCycleForTable.cutoffs.filter(
      (r) =>
        r.category.toLowerCase().includes(q) || r.subCategory.toLowerCase().includes(q)
    );
  }, [activeCycleForTable, tableSearch]);

  return (
    <div className="space-y-6">
      {/* ── 0. FIRST-GLANCE ORIENTATION STRIP ── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3.5 text-white shadow-xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-white mt-0.5 sm:mt-0">
            <Compass className="h-4 w-4" />
          </span>
          <p className="text-xs sm:text-sm font-medium text-slate-200 leading-relaxed">
            <strong className="font-extrabold text-white">कट-ऑफ व जागांचे विश्लेषण:</strong> परीक्षा, पद आणि तुमचा प्रवर्ग (Category) निवडा—मागील वर्षांत जागा (Vacancies) बदलल्यावर मेरीट कसे बदलले हे एकाच कार्डवर पहा.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 border border-slate-700">
            1. परीक्षा व प्रवर्ग निवडा
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 border border-slate-700">
            2. गुण व जागा तपासा
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
          <span className="rounded-lg bg-brand/20 text-brand px-2.5 py-1 border border-brand/30 font-extrabold">
            3. ग्रुपवर शेअर करा
          </span>
        </div>
      </div>

      {/* ── 1. INTERACTIVE 3-STEP FILTER BAR (Standardized p-5 sm:p-6) ── */}
      <section
        aria-label="Cut-off Filter Controls"
        className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-200 pb-4 mb-5">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-ink shrink-0" />
            <h2 className="text-xs sm:text-sm font-extrabold text-ink uppercase tracking-wider">
              परीक्षा, पद आणि आरक्षण प्रवर्ग निवडा (Select Exam &amp; Quota)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border border-slate-200 bg-surface px-2.5 py-1 font-bold text-ink">
              {currentStream.stage}
            </span>
            <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-extrabold text-white">
              एकूण गुण: {currentStream.maxMarks} Marks
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Selector 1: Exam Stream */}
          <div className="md:col-span-4 min-w-0">
            <label
              htmlFor="stream-select"
              className="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5"
            >
              1. परीक्षा आणि टप्पा (Exam Stream)
            </label>
            <select
              id="stream-select"
              value={selectedStreamId}
              onChange={(e) => handleStreamChange(e.target.value)}
              className="w-full truncate rounded-xl border border-slate-300 bg-surface px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              {streams.map((s) => (
                <option key={s.streamId} value={s.streamId}>
                  {s.streamName} ({s.maxMarks}M)
                </option>
              ))}
            </select>
          </div>

          {/* Selector 2: Cadre / Post */}
          <div className="md:col-span-4 min-w-0">
            <label
              htmlFor="post-select"
              className="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5"
            >
              2. पद / संवर्ग (Post / Cadre)
            </label>
            <select
              id="post-select"
              value={selectedPostId}
              onChange={(e) => handlePostChange(e.target.value)}
              className="w-full truncate rounded-xl border border-slate-300 bg-surface px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              {currentStream.posts.map((p) => (
                <option key={p.postId} value={p.postId}>
                  {p.postName}
                </option>
              ))}
            </select>
          </div>

          {/* Selector 3: Category & Horizontal Sub-Quota */}
          <div className="md:col-span-4 grid grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <label
                htmlFor="cat-select"
                className="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5 truncate"
              >
                3. प्रवर्ग (Category)
              </label>
              <select
                id="cat-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full truncate rounded-xl border border-slate-300 bg-surface px-3 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="subcat-select"
                className="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5 truncate"
              >
                उप-आरक्षण (Sub-Quota)
              </label>
              <select
                id="subcat-select"
                value={activeSubCategory}
                onChange={(e) => setSelectedSubCategory(e.target.value)}
                className="w-full truncate rounded-xl border border-slate-300 bg-surface px-3 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {availableSubCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. MULTI-YEAR PARALLEL TREND ENGINE + VIRAL SCORECARD ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left 8 Cols: Multi-Year Merit vs Vacancy Cards */}
        <section
          aria-label="Multi-Cycle Cut-Off Trend"
          className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs min-w-0"
        >
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
              <div className="min-w-0">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand">
                  मागील वर्षांचा मेरीट आणि जागांचा ट्रेंड (Merit vs. Vacancy Trend)
                </span>
                <h3 className="text-base sm:text-xl font-black text-ink mt-0.5 break-words">
                  {currentPost.postName} — {selectedCategory} ({activeSubCategory})
                </h3>
              </div>
              <span className="rounded-lg border border-slate-200 bg-surface px-3 py-1 text-xs font-extrabold text-ink shrink-0">
                पैकी: {currentStream.maxMarks} गुण
              </span>
            </div>

            {/* Parallel Cycle Cards */}
            <div
              className={`grid grid-cols-1 gap-3.5 ${
                trendSeries.length >= 4
                  ? 'sm:grid-cols-2 xl:grid-cols-4'
                  : trendSeries.length === 3
                  ? 'sm:grid-cols-3'
                  : 'sm:grid-cols-2'
              }`}
            >
              {trendSeries.map((item, idx) => {
                const pct =
                  item.marks !== null
                    ? Math.min(100, Number(((item.marks / currentStream.maxMarks) * 100).toFixed(1)))
                    : 0;

                return (
                  <div
                    key={item.year}
                    className={`relative flex flex-col justify-between rounded-xl border p-4 transition-all ${
                      idx === 0
                        ? 'border-slate-900 bg-surface ring-1 ring-slate-900/10 shadow-2xs'
                        : 'border-slate-200 bg-surface/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-black text-ink">
                          {item.year}
                          {idx === 0 && (
                            <span className="rounded bg-brand px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-white">
                              Latest
                            </span>
                          )}
                        </span>
                        <span className="rounded bg-card px-2 py-0.5 font-mono text-[10px] font-bold text-muted border border-slate-200 truncate">
                          Advt {item.advtNo}
                        </span>
                      </div>

                      {/* Main Cut-Off Score */}
                      <div className="mt-3 flex items-baseline gap-1.5">
                        {item.marks !== null ? (
                          <>
                            <span className="text-3xl font-black tracking-tight text-ink">
                              {item.marks.toFixed(2)}
                            </span>
                            <span className="text-xs font-bold text-muted">
                              / {currentStream.maxMarks}
                            </span>
                          </>
                        ) : (
                          <span className="text-base font-extrabold text-muted">
                            पदे नाहीत (---)
                          </span>
                        )}
                      </div>

                      {/* YoY Delta Badge */}
                      <div className="mt-1.5 min-h-[20px]">
                        {item.delta !== null ? (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                              item.delta > 0
                                ? 'text-rose-700'
                                : item.delta < 0
                                ? 'text-emerald-700'
                                : 'text-muted'
                            }`}
                          >
                            {item.delta > 0 ? (
                              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                            ) : item.delta < 0 ? (
                              <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Minus className="h-3.5 w-3.5 shrink-0" />
                            )}
                            {item.delta > 0 ? `+${item.delta.toFixed(2)}` : item.delta.toFixed(2)} गुण
                            (मागील वर्षापेक्षा)
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-muted">
                            तुलनेसाठी मूळ वर्ष (Baseline)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Visual Bar + Declared Vacancies */}
                    <div className="mt-4 pt-3 border-t border-slate-200">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="flex items-center gap-1.5 font-extrabold text-ink">
                          <Briefcase className="h-3.5 w-3.5 text-brand shrink-0" />
                          {item.vacancies.toLocaleString()} जागा (Posts)
                        </span>
                        {item.marks !== null && (
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-ink">
                            {pct}%
                          </span>
                        )}
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-brand transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Parallel Category Parity Callout */}
          {matchingParityCategories.length > 0 && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-extrabold">समान कट-ऑफ (Merit Parity - {latestCycle.year}): </span>
                या परीक्षेत{' '}
                <span className="font-extrabold">
                  {selectedCategory}, {matchingParityCategories.join(', ')} ({activeSubCategory})
                </span>{' '}
                या सर्व प्रवर्गांचा कट-ऑफ अगदी समान म्हणजेच{' '}
                <span className="font-black underline">{latestMarkForSelection?.toFixed(2)}</span>{' '}
                गुण होता.
              </div>
            </div>
          )}
        </section>

        {/* Right 4 Cols: Viral Shareable Snapshot Card */}
        <aside
          aria-label="Share Cut-Off Scorecard"
          className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 text-white shadow-xs min-w-0"
        >
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3.5 mb-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand">
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                स्टडी ग्रुप स्कोअरकार्ड
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                WhatsApp / Telegram
              </span>
            </div>

            {/* Live Preview of the Plain-Text Scorecard */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 overflow-hidden">
              <div className="font-bold text-brand mb-1 truncate">
                📊 {currentStream.shortName} ({currentPost.shortCode})
              </div>
              <div className="text-[11px] text-slate-300 mb-2.5 truncate">
                प्रवर्ग: {selectedCategory} ({activeSubCategory}) • {currentStream.maxMarks}M पैकी
              </div>
              <div className="space-y-1.5 border-y border-slate-800 py-2.5 my-2">
                {trendSeries.map((item) => (
                  <div key={item.year} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      • <strong>{item.year}:</strong>{' '}
                      {item.marks !== null ? item.marks.toFixed(2) : '---'}
                    </span>
                    <span className="text-slate-300 shrink-0 text-[11px]">
                      ({item.vacancies} जागा)
                    </span>
                  </div>
                ))}
              </div>
              <div className="text-[11px] font-bold text-emerald-400 truncate">
                mpsc.ai/mpsc-cut-offs
              </div>
            </div>
          </div>

          {/* Direct Share Action Buttons */}
          <div className="mt-5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                WhatsApp शेअर
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-sky-500"
              >
                <Send className="h-3.5 w-3.5 shrink-0" />
                Telegram शेअर
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyShareCard}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-700 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    कॉपी झाले!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    टेक्स्ट कॉपी करा
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-brand/90 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                इतर ॲप्स
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* ── 3. CROSS-CADRE COMPARISON MATRIX (Mobile Cards + Desktop Table = Zero Overflow) ── */}
      {currentStream.posts.length > 1 && (
        <section
          aria-label="Cadre Comparison Matrix"
          className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-4 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-ink shrink-0" />
                <h3 className="text-sm sm:text-base font-extrabold text-ink">
                  पदानुसार कट-ऑफ आणि जागांची तुलना ({selectedCategory} - {activeSubCategory})
                </h3>
              </div>
              <p className="text-xs font-medium text-muted mt-1">
                कोणत्याही पदावर क्लिक करून त्याचे सविस्तर विश्लेषण वर पहा (Compare ASO, STI, PSI &amp; Group C cadres).
              </p>
            </div>
          </div>

          {/* Mobile View (<640px): Zero-Overflow Stacked Cards */}
          <div className="grid grid-cols-1 gap-3 sm:hidden">
            {currentStream.posts.map((post) => {
              const isSelected = post.postId === currentPost.postId;
              return (
                <button
                  key={post.postId}
                  type="button"
                  onClick={() => handlePostChange(post.postId)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 bg-surface ring-1 ring-slate-900/10'
                      : 'border-slate-200 bg-card hover:bg-surface'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white shrink-0">
                        {post.shortCode}
                      </span>
                      <span className="text-xs font-extrabold text-ink truncate">
                        {post.postName}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-extrabold text-brand shrink-0">
                        निवडलेले ✓
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80">
                    {currentStream.posts[0].cycles.map((refCycle) => {
                      const c = post.cycles.find((cy) => cy.year === refCycle.year);
                      const entry = c?.cutoffs.find(
                        (item) =>
                          item.category === selectedCategory &&
                          item.subCategory === activeSubCategory
                      );
                      return (
                        <div key={refCycle.year} className="rounded-lg bg-surface p-2 border border-slate-200/70">
                          <span className="block text-[10px] font-bold text-muted">
                            {refCycle.year}
                          </span>
                          {entry && entry.marks !== null ? (
                            <>
                              <span className="block font-mono text-xs font-black text-ink mt-0.5">
                                {entry.marks.toFixed(2)}
                              </span>
                              <span className="block text-[10px] font-semibold text-muted">
                                {c?.vacancies} जागा
                              </span>
                            </>
                          ) : (
                            <span className="block text-xs font-bold text-muted mt-0.5">---</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Tablet & Desktop View (>=640px): Clean Semantic Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-muted bg-surface">
                  <th className="py-3 px-4 rounded-tl-lg">पद / संवर्ग (Cadre)</th>
                  {currentStream.posts[0].cycles.map((c) => (
                    <th key={c.year} className="py-3 px-4">
                      {c.year} कट-ऑफ (जागा)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {currentStream.posts.map((post) => (
                  <tr
                    key={post.postId}
                    onClick={() => handlePostChange(post.postId)}
                    className={`cursor-pointer transition-colors ${
                      post.postId === currentPost.postId
                        ? 'bg-slate-100/90 font-bold'
                        : 'hover:bg-surface'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold text-ink">
                      <span className="inline-block rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white mr-2">
                        {post.shortCode}
                      </span>
                      {post.postName}
                    </td>
                    {currentStream.posts[0].cycles.map((refCycle) => {
                      const c = post.cycles.find((cy) => cy.year === refCycle.year);
                      const entry = c?.cutoffs.find(
                        (item) =>
                          item.category === selectedCategory &&
                          item.subCategory === activeSubCategory
                      );
                      return (
                        <td key={refCycle.year} className="py-3.5 px-4 whitespace-nowrap">
                          {entry && entry.marks !== null ? (
                            <div className="flex items-baseline gap-1.5">
                              <span className="font-mono text-sm font-black text-ink">
                                {entry.marks.toFixed(2)}
                              </span>
                              <span className="text-xs font-semibold text-muted">
                                ({c?.vacancies} जागा)
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-bold text-muted">---</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── 4. INLINE PRACTICE OMR ACTION BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm sm:text-base font-extrabold text-ink">
              {currentStream.shortName} साठी घरीच मॉक टेस्ट सोडवताय?
            </h4>
            <p className="text-xs font-medium text-muted mt-0.5 leading-relaxed">
              आयोगाच्या ५-प्रश्नांच्या गटानुसार आणि ७-अंकी बैठक क्रमांकासह तयार केलेली A4 सराव OMR शीट (PDF) मोफत डाउनलोड करा.
            </p>
          </div>
        </div>
        <Link
          href="/omr-generator"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-brand/90 shrink-0"
        >
          सराव OMR शीट डाउनलोड करा
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* ── 5. COMPLETE CATEGORY-WISE CUT-OFF LEDGER (100% Mobile Safe) ── */}
      <section
        aria-label="Complete Category-Wise Cutoff Table"
        className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-4 mb-4">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-ink">
              संपूर्ण प्रवर्गनिहाय कट-ऑफ तक्ता ({activeCycleForTable.year})
            </h3>
            <p className="text-xs font-medium text-muted mt-0.5">
              {currentPost.postName} • जाहिरात क्र. {activeCycleForTable.advtNo} •{' '}
              {activeCycleForTable.vacancies.toLocaleString()} एकूण पदे • ट्रेंड पाहण्यासाठी कोणत्याही ओळीवर टॅप करा
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Year Switcher Pills */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-surface p-1">
              {currentPost.cycles.map((c) => (
                <button
                  key={c.year}
                  type="button"
                  onClick={() => setActiveTableYear(c.year)}
                  className={`min-h-[44px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                    activeTableYear === c.year
                      ? 'bg-brand text-white shadow-2xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {c.year}
                </button>
              ))}
            </div>

            {/* Instant Search Filter */}
            <div className="relative flex-1 sm:flex-initial min-w-[180px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="प्रवर्ग शोधा (उदा. Female, OBC, EWS)..."
                className="min-h-[44px] w-full sm:w-60 rounded-xl border border-slate-300 bg-surface pl-8 pr-3 py-2 text-xs font-bold text-ink placeholder:font-medium placeholder:text-muted focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>
        </div>

        {/* Mobile-First Table: Zero horizontal scroll needed, % of Max always visible */}
        <div className="min-w-0">
          <table className="w-full text-left border-collapse table-fixed sm:table-auto">
            <thead>
              <tr className="border-b border-slate-200 bg-surface text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-muted">
                <th className="py-3 px-2.5 sm:px-4 w-[32%] sm:w-auto">प्रवर्ग (Category)</th>
                <th className="py-3 px-2 sm:px-4 w-[33%] sm:w-auto">उप-आरक्षण (Quota)</th>
                <th className="py-3 px-2.5 sm:px-4 text-right w-[35%] sm:w-auto">
                  कट-ऑफ व % ({currentStream.maxMarks}M)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {filteredTableRows.length > 0 ? (
                filteredTableRows.map((row, i) => {
                  const isSelected =
                    row.category === selectedCategory && row.subCategory === activeSubCategory;
                  const pct =
                    row.marks !== null
                      ? ((row.marks / currentStream.maxMarks) * 100).toFixed(1)
                      : null;

                  return (
                    <tr
                      key={`${row.category}-${row.subCategory}-${i}`}
                      onClick={() => {
                        setSelectedCategory(row.category);
                        setSelectedSubCategory(row.subCategory);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-slate-100 font-bold' : 'hover:bg-surface'
                      }`}
                    >
                      <td className="py-3 px-2.5 sm:px-4 font-extrabold text-ink truncate">
                        {row.category}
                      </td>
                      <td className="py-3 px-2 sm:px-4 font-semibold text-muted break-words">
                        {row.subCategory}
                      </td>
                      <td className="py-3 px-2.5 sm:px-4 text-right whitespace-nowrap">
                        {row.marks !== null ? (
                          <div className="inline-flex items-center justify-end gap-1.5 sm:gap-2.5">
                            <span className="font-mono text-xs sm:text-sm font-black text-ink">
                              {row.marks.toFixed(2)}
                            </span>
                            <span className="inline-block w-[46px] sm:w-[52px] text-center rounded-md bg-surface border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-extrabold text-muted">
                              {pct}%
                            </span>
                          </div>
                        ) : (
                          <span className="font-mono text-xs font-bold text-muted">---</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={3} className="py-8 px-4 text-center">
                    <p className="text-xs sm:text-sm font-bold text-ink">
                      या शोधासाठी कोणताही प्रवर्ग सापडला नाही.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTableSearch('')}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-surface px-3 py-1.5 text-xs font-extrabold text-ink hover:bg-slate-100 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      सर्व प्रवर्ग पुन्हा पहा
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}