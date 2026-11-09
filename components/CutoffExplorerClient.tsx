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
    const nextPost = currentStream.posts.find((p) => p.postId === newPostId) || currentStream.posts[0];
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

  // Build Viral Shareable Text Card (Updated with /mpsc-cut-offs route)
  const shareText = useMemo(() => {
    const lines = [
      `📊 *${currentStream.shortName} (${currentPost.shortCode}) Cut-Off Trend*`,
      `Category: *${selectedCategory} (${activeSubCategory})* | Out of ${currentStream.maxMarks} Marks`,
      ``,
      ...trendSeries.map((item) => {
        const scoreStr = item.marks !== null ? `${item.marks.toFixed(2)}` : 'N/A';
        const pctStr =
          item.marks !== null
            ? ` (${((item.marks / currentStream.maxMarks) * 100).toFixed(1)}%)`
            : '';
        return `• *${item.year}:* ${scoreStr}${pctStr} — _${item.vacancies} Posts_`;
      }),
      ``,
      `Compare category & post-wise MPSC trends: https://mpsc.ai/mpsc-cut-offs`,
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
      {/* ── 0. FIRST-GLANCE ORIENTATION STRIP (Instant Mental Model, Zero Bloat) ── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-900 px-4 py-3 text-white shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand text-white">
            <Compass className="h-3.5 w-3.5" />
          </span>
          <p className="text-xs sm:text-sm font-medium text-slate-200">
            <strong className="font-extrabold text-white">What you’re viewing:</strong> Official MPSC qualifying cut-offs paired directly with declared post vacancies so you can see how seat changes impact merit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">
          <span className="rounded-md bg-slate-800 px-2 py-1 border border-slate-700">
            1. Pick Exam &amp; Quota
          </span>
          <ChevronRight className="h-3 w-3 text-slate-500 hidden sm:inline" />
          <span className="rounded-md bg-slate-800 px-2 py-1 border border-slate-700">
            2. Track Marks vs. Seats
          </span>
          <ChevronRight className="h-3 w-3 text-slate-500 hidden sm:inline" />
          <span className="rounded-md bg-brand/20 text-brand px-2 py-1 border border-brand/30">
            3. Share Card
          </span>
        </div>
      </div>

      {/* ── 1. INTERACTIVE 3-STEP FILTER BAR ── */}
      <section
        aria-label="Cut-off Filter Controls"
        className="rounded-2xl border border-slate-200 bg-card p-4 sm:p-5 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-brand" />
            <h2 className="text-xs sm:text-sm font-extrabold text-ink uppercase tracking-wider">
              Select Exam, Post &amp; Reservation Quota
            </h2>
          </div>

          {/* Active Selection Summary Breadcrumb */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-bold text-ink">
              {currentStream.stage}
            </span>
            <span className="rounded-md bg-brand/10 px-2.5 py-1 font-extrabold text-brand">
              Out of {currentStream.maxMarks} Marks
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
          {/* Selector 1: Exam Stream */}
          <div className="md:col-span-4">
            <label
              htmlFor="stream-select"
              className="block text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5"
            >
              1. Exam Stream &amp; Stage
            </label>
            <select
              id="stream-select"
              value={selectedStreamId}
              onChange={(e) => handleStreamChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-brand focus:bg-card focus:outline-none focus:ring-1 focus:ring-brand"
            >
              {streams.map((s) => (
                <option key={s.streamId} value={s.streamId}>
                  {s.streamName} ({s.maxMarks}M)
                </option>
              ))}
            </select>
          </div>

          {/* Selector 2: Cadre / Post */}
          <div className="md:col-span-4">
            <label
              htmlFor="post-select"
              className="block text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5"
            >
              2. Post / Cadre
            </label>
            <select
              id="post-select"
              value={selectedPostId}
              onChange={(e) => handlePostChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-brand focus:bg-card focus:outline-none focus:ring-1 focus:ring-brand"
            >
              {currentStream.posts.map((p) => (
                <option key={p.postId} value={p.postId}>
                  {p.postName}
                </option>
              ))}
            </select>
          </div>

          {/* Selector 3: Category & Horizontal Sub-Quota */}
          <div className="md:col-span-4 grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="cat-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5"
              >
                3. Category
              </label>
              <select
                id="cat-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-brand focus:bg-card focus:outline-none focus:ring-1 focus:ring-brand"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="subcat-select"
                className="block text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5"
              >
                Sub-Quota
              </label>
              <select
                id="subcat-select"
                value={activeSubCategory}
                onChange={(e) => setSelectedSubCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-surface px-3 py-2.5 text-xs sm:text-sm font-bold text-ink focus:border-brand focus:bg-card focus:outline-none focus:ring-1 focus:ring-brand"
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
        <div className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand">
                  Multi-Cycle Merit vs. Vacancy Trend
                </span>
                <h3 className="text-lg sm:text-xl font-black text-ink mt-0.5">
                  {currentPost.postName} — {selectedCategory} ({activeSubCategory})
                </h3>
              </div>
              <span className="rounded-lg border border-slate-200 bg-surface px-3 py-1 text-xs font-bold text-muted">
                Max Marks: {currentStream.maxMarks}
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
                        ? 'border-brand bg-brand/[0.03] ring-1 ring-brand/30'
                        : 'border-slate-200 bg-surface/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-ink">Cycle {item.year}</span>
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-muted border border-slate-200">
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
                          <span className="text-lg font-bold text-muted">No Vacancy (---)</span>
                        )}
                      </div>

                      {/* YoY Delta Badge */}
                      <div className="mt-1.5 min-h-[20px]">
                        {item.delta !== null ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              item.delta > 0
                                ? 'text-rose-600'
                                : item.delta < 0
                                ? 'text-emerald-600'
                                : 'text-muted'
                            }`}
                          >
                            {item.delta > 0 ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : item.delta < 0 ? (
                              <TrendingDown className="h-3 w-3" />
                            ) : (
                              <Minus className="h-3 w-3" />
                            )}
                            {item.delta > 0 ? `+${item.delta.toFixed(2)}` : item.delta.toFixed(2)} vs
                            prev cycle
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-muted">
                            Baseline cycle in series
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Visual Bar + Declared Vacancies */}
                    <div className="mt-4 pt-3 border-t border-slate-200/80">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="flex items-center gap-1 font-bold text-ink">
                          <Briefcase className="h-3.5 w-3.5 text-brand" />
                          {item.vacancies.toLocaleString()} Posts
                        </span>
                        {item.marks !== null && (
                          <span className="rounded bg-brand/10 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-brand">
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
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
              <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold">Category Merit Convergence ({latestCycle.year}): </span>
                In this cycle,{' '}
                <span className="font-bold">
                  {selectedCategory}, {matchingParityCategories.join(', ')} ({activeSubCategory})
                </span>{' '}
                all shared the exact same qualifying cut-off of{' '}
                <span className="font-black underline">{latestMarkForSelection?.toFixed(2)}</span>.
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Viral Shareable Snapshot Card */}
        <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5 text-white shadow-md">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand">
                <Share2 className="h-3.5 w-3.5" />
                Shareable Study-Group Card
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                WhatsApp / Telegram
              </span>
            </div>

            {/* Live Preview of the Plain-Text Scorecard */}
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/90 p-3.5 font-mono text-xs leading-relaxed text-slate-200">
              <div className="font-bold text-brand mb-1">
                📊 {currentStream.shortName} ({currentPost.shortCode}) Trend
              </div>
              <div className="text-[11px] text-slate-400 mb-2.5">
                Category: {selectedCategory} ({activeSubCategory}) • Out of {currentStream.maxMarks}M
              </div>
              <div className="space-y-1 border-y border-slate-800 py-2 my-2">
                {trendSeries.map((item) => (
                  <div key={item.year} className="flex items-center justify-between">
                    <span>
                      • <strong>{item.year}:</strong>{' '}
                      {item.marks !== null ? item.marks.toFixed(2) : '---'}
                    </span>
                    <span className="text-slate-400">({item.vacancies} Posts)</span>
                  </div>
                ))}
              </div>
              <div className="text-[10px] text-emerald-400 truncate">
                mpsc.ai/mpsc-cut-offs
              </div>
            </div>
          </div>

          {/* Direct Share Action Buttons */}
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-sky-500"
              >
                <Send className="h-3.5 w-3.5" />
                Telegram
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyShareCard}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-700 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Text
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-brand/40 bg-brand/15 px-3 py-2.5 text-xs font-bold text-brand transition-colors hover:bg-brand/25 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                More Apps
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. POPULAR POSTS COMPARISON MATRIX (GROUP B CADRES: ASO vs STI vs PSI) ── */}
      {currentStream.posts.length > 1 && (
        <section
          aria-label="Cadre Comparison Matrix"
          className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-brand" />
                <h3 className="text-base font-extrabold text-ink">
                  Cross-Cadre Merit &amp; Vacancy Comparison ({selectedCategory} - {activeSubCategory})
                </h3>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Tap any post row below to switch the main view and compare cut-offs across{' '}
                {currentStream.streamName}.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-muted bg-surface">
                  <th className="py-3 px-3 sm:px-4 rounded-tl-lg">Cadre / Post</th>
                  {currentStream.posts[0].cycles.map((c) => (
                    <th key={c.year} className="py-3 px-3 sm:px-4">
                      {c.year} Cut-Off (Seats)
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
                        ? 'bg-brand/5 font-bold'
                        : 'hover:bg-surface'
                    }`}
                  >
                    <td className="py-3.5 px-3 sm:px-4 font-bold text-ink">
                      <span className="inline-block rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-black text-ink mr-1.5">
                        {post.shortCode}
                      </span>
                      <span className="block sm:inline mt-0.5 sm:mt-0">{post.postName}</span>
                    </td>
                    {currentStream.posts[0].cycles.map((refCycle) => {
                      const c = post.cycles.find((cy) => cy.year === refCycle.year);
                      const entry = c?.cutoffs.find(
                        (item) =>
                          item.category === selectedCategory &&
                          item.subCategory === activeSubCategory
                      );
                      return (
                        <td key={refCycle.year} className="py-3.5 px-3 sm:px-4 whitespace-nowrap">
                          {entry && entry.marks !== null ? (
                            <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
                              <span className="text-sm font-black text-ink">
                                {entry.marks.toFixed(2)}
                              </span>
                              <span className="text-[11px] font-semibold text-muted">
                                ({c?.vacancies} posts)
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted">---</span>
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

      {/* ── 4. CONTEXTUAL TOOL BRIDGE TO OMR GENERATOR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-brand/30 bg-brand/[0.04] p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-ink">
              Practicing for {currentStream.shortName}? Simulate Real Exam Conditions
            </h4>
            <p className="text-xs text-muted mt-0.5">
              Download a 300-DPI A4 Practice OMR Sheet pre-configured with the official 5-question block matrix and 7-digit roll number grid.
            </p>
          </div>
        </div>
        <Link
          href="/omr-generator"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-brand/90 shrink-0"
        >
          Print Practice OMR Sheet
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* ── 5. FULL OFFICIAL CATEGORY MATRIX TABLE (MOBILE-FIRST: % VISIBLE ON ALL SCREENS) ── */}
      <section
        aria-label="Complete Category-Wise Cutoff Table"
        className="rounded-2xl border border-slate-200 bg-card p-4 sm:p-6 shadow-xs"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-ink">
              Complete Category-Wise Cut-Off Ledger ({activeCycleForTable.year})
            </h3>
            <p className="text-xs text-muted mt-0.5">
              {currentPost.postName} • Advt No. {activeCycleForTable.advtNo} •{' '}
              {activeCycleForTable.vacancies.toLocaleString()} Declared Vacancies • Tap any row to inspect trend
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
                  className={`rounded-lg px-3 py-1 text-xs font-extrabold transition-colors cursor-pointer ${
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
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter category (e.g., Female, EWS)..."
                className="w-full sm:w-56 rounded-xl border border-slate-200 bg-surface pl-8 pr-3 py-1.5 text-xs font-semibold text-ink placeholder:text-muted/70 focus:border-brand focus:bg-card focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Mobile-First Table: Zero horizontal scroll needed, % of Max always visible! */}
        <div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-surface text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-muted">
                <th className="py-3 px-2.5 sm:px-4">Category</th>
                <th className="py-3 px-2 sm:px-4">Sub-Quota</th>
                <th className="py-3 px-2.5 sm:px-4 text-right">
                  Cut-Off &amp; % ({currentStream.maxMarks}M)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {filteredTableRows.map((row, i) => {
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
                      isSelected ? 'bg-brand/8 font-bold' : 'hover:bg-surface/80'
                    }`}
                  >
                    <td className="py-3 px-2.5 sm:px-4 font-extrabold text-ink whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-semibold text-muted">
                      {row.subCategory}
                    </td>
                    <td className="py-3 px-2.5 sm:px-4 text-right whitespace-nowrap">
                      {row.marks !== null ? (
                        <div className="inline-flex items-center justify-end gap-1.5 sm:gap-2.5">
                          <span className="font-mono text-xs sm:text-sm font-black text-ink">
                            {row.marks.toFixed(2)}
                          </span>
                          <span className="inline-block w-[46px] sm:w-[52px] text-center rounded-md bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold text-muted">
                            {pct}%
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-xs text-muted">---</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}