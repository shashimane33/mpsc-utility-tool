// app/typing-simulator/page.tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import ActiveWordHelper from '@/components/ActiveWordHelper';
import TypingMetric from '@/components/TypingMetric';
import WordRenderer from '@/components/WordRenderer';
import TypingRulesInfo from '@/components/TypingRulesInfo';
import { AdSpace } from '@/components/AdSpace';
import { Keyboard, Play, RotateCcw, CheckCircle2, XCircle, ChevronDown, Square } from 'lucide-react';

import { LanguageKey, DurationKey, TestResult } from '@/types/typing';
import { ERROR_LIMIT, CHUNK, LANGUAGES, DURATIONS, MARATHI_MAP } from '@/utils/typingConstants';
import { formatTime, evaluate } from '@/utils/typingHelpers';

export default function TypingSimulatorPage() {
    const [phase, setPhase] = useState<'setup' | 'active' | 'result'>('setup');
    const [language, setLanguage] = useState<LanguageKey>('en');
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

    const finishTest = useCallback((elapsedSec: number) => {
        const minutes = Math.max(elapsedSec, 1) / 60;
        const { total, wrong } = evaluate(typedWords, activeWords, true);
        const gross = keystrokes / 5 / minutes;
        const net = Math.max(0, gross - wrong / minutes);
        const errorPct = total ? (wrong / total) * 100 : 0;

        setResult({ gross, net, keys: keystrokes, errorPct, wrong, total });
        setPhase('result');
    }, [activeWords, typedWords, keystrokes]);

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

    if (phase === 'active') {
        return (
            <div className="flex min-h-dvh flex-col items-center my-8 bg-background text-ink cursor-text" onClick={() => inputRef.current?.focus()}>
                <div className="w-full max-w-5xl px-8">
                    <div className="flex items-center justify-between mb-8 opacity-50 transition-opacity hover:opacity-100">
                        <div className="flex gap-8">
                            <TypingMetric label="Time" value={formatTime(remaining)} danger={remaining <= 10} />
                            <TypingMetric label="WPM" value={Math.round(liveWpm)} />
                            <TypingMetric label="Errors" value={`${liveError.toFixed(1)}%`} danger={liveError > ERROR_LIMIT} />
                        </div>
                        <button onClick={() => finishTest((Date.now() - startRef.current) / 1000)} className="flex items-center gap-2 rounded-md border border-slate-300 bg-card px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-slate-100 hover:text-ink">
                            <Square className="h-4 w-4" />
                            End Test
                        </button>
                    </div>
                    
                    <ActiveWordHelper activeWord={activeWord} language={language} />

                    <div className="font-mono relative select-none leading-relaxed">
                        {visibleWords.map((targetWord, i) => {
                            const globalIdx = chunkStart + i;
                            const typedWord = globalIdx <= currentWordIdx ? typedWords[globalIdx] : undefined;
                            const isActive = globalIdx === currentWordIdx;
                            return (
                                <WordRenderer key={globalIdx} targetWord={targetWord} typedWord={typedWord} isActive={isActive} />
                            );
                        })}
                    </div>

                    <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} onPaste={blockClipboard} onCopy={blockClipboard} className="absolute -z-10 opacity-0 pointer-events-none" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
                </div>
            </div>
        );
    }

    if (phase === 'result' && result) {
        const qualified = result.errorPct <= ERROR_LIMIT;
        return (
            <div className="flex min-h-dvh flex-col items-center my-8 bg-background text-ink p-4">
                <div className="w-full max-w-3xl">
                    <div className="flex items-center gap-4 mb-8">
                        {qualified ? <CheckCircle2 className="h-8 w-8 text-green-600" /> : <XCircle className="h-8 w-8 text-red-600" />}
                        <h1 className="text-3xl font-bold tracking-tight">{qualified ? 'Test Qualified' : 'Test Disqualified'}</h1>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
                        <TypingMetric label="WPM" value={Math.round(result.net)} />
                        <TypingMetric label="Accuracy" value={`${(100 - result.errorPct).toFixed(1)}%`} danger={!qualified} />
                        <TypingMetric label="Keystrokes" value={result.keys} />
                        <TypingMetric label="Bad Words" value={result.wrong} />
                    </div>
                    <button onClick={() => setPhase('setup')} className="flex items-center gap-2 rounded-md bg-ink px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ink/80">
                        <RotateCcw className="h-4 w-4" />
                        Restart Test
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-dvh flex-col items-center my-10 bg-background text-ink p-4">
            <div className="w-full max-w-lg">
                <div className="mb-10 flex items-center gap-3">
                    <Keyboard className="h-8 w-8 text-brand" strokeWidth={1.5} />
                    <h1 className="text-2xl font-bold tracking-tight">Typing Simulator</h1>
                </div>
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase text-muted tracking-wider">Language</label>
                            <div className="relative">
                                <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageKey)} className="w-full appearance-none rounded-md border border-slate-200 bg-card py-2.5 pl-3 pr-10 text-sm font-medium outline-none focus:border-brand focus:ring-1 focus:ring-brand">
                                    {Object.entries(LANGUAGES).map(([key, l]) => <option key={key} value={key}>{l.label} ({l.targetWpm} WPM)</option>)}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            </div>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase text-muted tracking-wider">Duration</label>
                            <div className="relative">
                                <select value={duration} onChange={(e) => setDuration(Number(e.target.value) as DurationKey)} className="w-full appearance-none rounded-md border border-slate-200 bg-card py-2.5 pl-3 pr-10 text-sm font-medium outline-none focus:border-brand focus:ring-1 focus:ring-brand">
                                    {DURATIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            </div>
                        </div>
                    </div>
                    <button onClick={startTest} className="flex w-full items-center justify-center gap-2 rounded-md bg-brand py-3 text-sm font-semibold text-white transition-all hover:bg-brand/90 hover:shadow-md">
                        <Play className="h-4 w-4 fill-current" />
                        Begin Assessment
                    </button>
                </div>
            </div>
            
            <div className="mt-12 opacity-50"><AdSpace type="bottom" /></div>
            <TypingRulesInfo />
        </div>
    );
}