// app/typing-simulator/page.tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import ActiveWordHelper from '@/components/ActiveWordHelper';
import TypingMetric from '@/components/TypingMetric';
import WordRenderer from '@/components/WordRenderer';
import TypingRulesInfo from '@/components/TypingRulesInfo';
import ToolLinkMesh from '@/components/ToolLinkMesh';
import AdSpace from '@/components/AdSpace';
import {
  Keyboard,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ChevronDown,
  Square,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

import { LanguageKey, DurationKey, TestResult } from '@/types/typing';
import { ERROR_LIMIT, CHUNK, LANGUAGES, DURATIONS, MARATHI_MAP } from '@/utils/typingConstants';
import { formatTime, evaluate } from '@/utils/typingHelpers';

export default function TypingSimulatorPage() {
  const [phase, setPhase] = useState<'setup' | 'active' | 'result'>('setup');
  const [language, setLanguage] = useState<LanguageKey>('mr');
  const [duration, setDuration] = useState<DurationKey>(600);
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState('');
  const [keystrokes, setKeystrokes] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<TestResult | null>(null);
  const [activeWords, setActiveWords] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<number>(0);

  const typedWords = input.split(' ');
  const currentWordIdx = typedWords.length - 1;
  const chunkStart = Math.floor(currentWordIdx / CHUNK) * CHUNK;
  const visibleWords = activeWords.slice(chunkStart, chunkStart + CHUNK);
  const activeWord = activeWords[currentWordIdx];

  const startTest = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/passages?lang=${language}`);
      const data = await res.json();
      if (data.passage) {
        const multiPassage = Array(15).fill(data.passage).join(' ');
        setActiveWords(multiPassage.split(/\s+/));
      }
    } catch (err) {
      const fallback = LANGUAGES[language].passage;
      setActiveWords(Array(15).fill(fallback).join(' ').split(/\s+/));
    } finally {
      setIsLoading(false);
      setInput('');
      setKeystrokes(0);
      setElapsed(0);
      setResult(null);
      startRef.current = Date.now();
      setPhase('active');
    }
  };

  const finishTest = useCallback(
    (elapsedSec: number) => {
      const minutes = Math.max(elapsedSec, 1) / 60;
      const { total, wrong } = evaluate(typedWords, activeWords, true);
      const gross = keystrokes / 5 / minutes;
      const net = Math.max(0, gross - wrong / minutes);
      const errorPct = total ? (wrong / total) * 100 : 0;

      setResult({ gross, net, keys: keystrokes, errorPct, wrong, total });
      setPhase('result');
    },
    [activeWords, typedWords, keystrokes]
  );

  useEffect(() => {
    if (phase !== 'active') return undefined;
    const id = setInterval(() => {
      const sec = (Date.now() - startRef.current) / 1000;
      if (sec >= duration) finishTest(duration);
      else setElapsed(sec);
    }, 250);
    return () => clearInterval(id);
  }, [phase, finishTest, duration]);

  useEffect(() => {
    if (phase === 'active') {
      inputRef.current?.focus();
    }
  }, [phase]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (phase !== 'active') return;

    const hasModifier = e.ctrlKey || e.metaKey || e.altKey;
    const isPrintable = e.key.length === 1 && !hasModifier;

    if (language === 'mr' && isPrintable) {
      e.preventDefault();
      const mapped = MARATHI_MAP[e.key];

      if (mapped || e.key === 'f') {
        setKeystrokes((k) => k + 1);
        setInput((prev) => {
          if (prev.endsWith('\uE000')) {
            if (mapped && ['ा', 'े', 'ै', 'ो', 'ौ', 'ं', 'ः', '्'].includes(mapped)) {
              return prev.slice(0, -1) + 'ि' + mapped;
            }
            return prev.slice(0, -1) + mapped + 'ि';
          }
          if (e.key === 'f') return prev + '\uE000';
          if (!mapped) return prev;

          if (prev.endsWith('ा') && mapped === 'े') return prev.slice(0, -1) + 'ो';
          if (prev.endsWith('ा') && mapped === 'ै') return prev.slice(0, -1) + 'ौ';
          if (prev.endsWith('अ') && mapped === 'ा') return prev.slice(0, -1) + 'आ';
          if (prev.endsWith('्') && mapped === 'ा') return prev.slice(0, -1);

          return prev + mapped;
        });
      } else if (e.key === ' ') {
        setKeystrokes((k) => k + 1);
        setInput((prev) => prev.replace(/\uE000$/, 'ि') + ' ');
      }
      return;
    }

    if (isPrintable || e.key === 'Backspace') {
      if (isPrintable) setKeystrokes((k) => k + 1);
    }
  };

  const blockClipboard = (e: React.ClipboardEvent | React.DragEvent) => e.preventDefault();

  const remaining = duration - elapsed;
  const live = evaluate(typedWords, activeWords, false);
  const liveError = live.total ? (live.wrong / live.total) * 100 : 0;
  const liveWpm = keystrokes / 5 / (Math.max(elapsed, 1) / 60);

  // ── ACTIVE TYPING VIEW ──
  if (phase === 'active') {
    return (
      <main
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 cursor-text select-none"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex flex-wrap items-center gap-6">
            <TypingMetric label="Time Left" value={formatTime(remaining)} danger={remaining <= 15} />
            <TypingMetric label="Live WPM" value={Math.round(liveWpm)} />
            <TypingMetric label="Errors" value={`${liveError.toFixed(1)}%`} danger={liveError > ERROR_LIMIT} />
          </div>
          <button
            onClick={() => finishTest((Date.now() - startRef.current) / 1000)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-900 hover:bg-slate-200 transition-colors shrink-0"
          >
            <Square className="h-3.5 w-3.5" />
            End Test Early
          </button>
        </div>

        <ActiveWordHelper activeWord={activeWord} language={language} />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm font-mono text-xl sm:text-2xl leading-[1.85] min-h-[400px]">
          {visibleWords.map((targetWord, i) => {
            const globalIdx = chunkStart + i;
            const typedWord = globalIdx <= currentWordIdx ? typedWords[globalIdx] : undefined;
            const isActive = globalIdx === currentWordIdx;
            return (
              <WordRenderer
                key={globalIdx}
                targetWord={targetWord}
                typedWord={typedWord}
                isActive={isActive}
              />
            );
          })}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={blockClipboard}
          onCopy={blockClipboard}
          className="absolute -z-10 opacity-0 pointer-events-none"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </main>
    );
  }

  // ── RESULT VIEW ──
  if (phase === 'result' && result) {
    const qualified = result.errorPct <= ERROR_LIMIT;
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div
          className={`rounded-2xl border p-8 shadow-sm text-center ${
            qualified ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'
          }`}
        >
          <div className="flex justify-center mb-4">
            {qualified ? (
              <CheckCircle2 className="h-14 w-14 text-emerald-600" />
            ) : (
              <XCircle className="h-14 w-14 text-red-600" />
            )}
          </div>
          <h1
            className={`text-2xl font-black tracking-tight ${
              qualified ? 'text-emerald-950' : 'text-red-950'
            }`}
          >
            {qualified
              ? 'Typing Skill Test Qualified!'
              : 'Test Disqualified (Exceeded 7% Error Limit)'}
          </h1>
          <p
            className={`mt-2 text-sm font-bold ${
              qualified ? 'text-emerald-800' : 'text-red-800'
            }`}
          >
            You typed {result.total} words with {result.wrong} mistakes (
            {(100 - result.errorPct).toFixed(1)}% Accuracy).
          </p>

          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <TypingMetric label="Net WPM" value={Math.round(result.net)} />
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <TypingMetric
                label="Accuracy"
                value={`${(100 - result.errorPct).toFixed(1)}%`}
                danger={!qualified}
              />
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <TypingMetric label="Keystrokes" value={result.keys} />
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <TypingMetric label="Bad Words" value={result.wrong} danger={result.wrong > 0} />
            </div>
          </div>

          <button
            onClick={() => setPhase('setup')}
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-slate-800 shadow-sm cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Test
          </button>
        </div>

        <ToolLinkMesh currentPath="/typing-simulator" />
        <AdSpace />
      </main>
    );
  }

  // ── SETUP VIEW ──
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Enterprise Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-brand shadow-2xs mt-0.5">
            <Keyboard className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 font-devanagari">
              MPSC Remington Typing Simulator (कौशल्य चाचणी)
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-700 max-w-3xl leading-relaxed">
              Practice official Marathi (30 WPM) and English (40 WPM) passages for Group C Clerk-Typist &amp; Tax Assistant skill tests with strict 7% error tracking.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs shrink-0">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Exam Standard
            </span>
            <span className="text-xs font-extrabold text-slate-950">
              Remington Unicode • 7% Limit
            </span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-stretch">
        {/* Left Column: Form Setup (Balanced vertically to match right column) */}
        <div className="lg:col-span-5 w-full flex">
          <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 mb-5">
                Configure Typing Test
              </h2>
              <div className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    Language &amp; Standard (भाषा)
                  </label>
                  <div className="relative">
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as LanguageKey)}
                      className="w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 py-3 pl-4 pr-10 text-sm font-bold text-slate-950 outline-none focus:border-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
                    >
                      {Object.entries(LANGUAGES).map(([key, l]) => (
                        <option key={key} value={key}>
                          {l.label} ({l.targetWpm} WPM Limit)
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
                  </div>
                  {language === 'mr' && (
                    <p className="mt-2 text-xs font-bold text-brand">
                      * Uses official Remington Unicode Mapping (No third-party IME required).
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    Test Duration (वेळ)
                  </label>
                  <div className="relative">
                    <select
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value) as DurationKey)}
                      className="w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 py-3 pl-4 pr-10 text-sm font-bold text-slate-950 outline-none focus:border-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900/10"
                    >
                      {DURATIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
                  </div>
                </div>

                <button
                  onClick={startTest}
                  disabled={isLoading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-extrabold text-white transition-all hover:bg-brand/90 hover:shadow-md focus:outline-none disabled:opacity-70 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                  ) : (
                    <Play className="h-4 w-4 fill-current shrink-0" />
                  )}
                  <span>Begin Assessment</span>
                </button>
              </div>
            </div>

            {/* Hardware & Exam Readiness Checklist to eliminate left-column dead space */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                Pre-Test Checklist (सूचना)
              </span>
              <ul className="space-y-1.5 text-xs font-medium text-slate-700 font-devanagari">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>तुमचा कीबोर्ड &apos;English (US)&apos; मोडवर ठेवा (मराठी मॅपिंग आपोआप होईल).</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>प्रत्येक शब्दानंतर अचूक Space दाबणे आवश्यक आहे.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Right Column: Rules Info */}
        <div className="lg:col-span-7 flex">
          <div className="w-full">
            <TypingRulesInfo />
          </div>
        </div>
      </div>

      <ToolLinkMesh currentPath="/typing-simulator" />
      <AdSpace />
    </main>
  );
}