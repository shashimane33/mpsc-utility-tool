'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Keyboard,
    Timer,
    Target,
    ShieldAlert,
    Play,
    RotateCcw,
    CheckCircle2,
    XCircle,
    ChevronDown,
    Square,
} from 'lucide-react';
import { AdSpace } from '@/components/AdSpace';

/* -------------------------------------------------------------------------- */
/*  Types & Interfaces                                                        */
/* -------------------------------------------------------------------------- */

type LanguageKey = 'en' | 'mr';
type DurationKey = 180 | 300 | 600;

interface TestResult {
    gross: number;
    net: number;
    keys: number;
    errorPct: number;
    wrong: number;
    total: number;
}

interface MetricProps {
    label: string;
    value: string | number;
    danger?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

const ERROR_LIMIT = 7;
const CHUNK = 30; // words to show at once for clean inline rendering

const LANGUAGES: Record<LanguageKey, { label: string; short: string; targetWpm: number; passage: string }> = {
    en: {
        label: 'English',
        short: 'English',
        targetWpm: 40,
        passage:
            'typing is a skill that improves with steady practice keep your eyes on the screen place your fingers on the home row and press each key with a light and even touch accuracy matters more than raw speed because every incorrect word counts against you take a deep breath stay calm and let a steady rhythm carry you',
    },
    mr: {
        label: 'Marathi',
        short: 'Marathi',
        targetWpm: 30,
        passage:
            'महाराष्ट्र लोकसेवा आयोगाच्या परीक्षेसाठी टंकलेखनाचा सराव नियमित करणे आवश्यक आहे वेग आणि अचूकता या दोन्ही गोष्टी महत्त्वाच्या आहेत दररोज थोडा सराव केल्यास यश नक्की मिळते',
    },
};

const DURATIONS: { label: string; value: DurationKey }[] = [
    { label: '3 Minutes', value: 180 },
    { label: '5 Minutes', value: 300 },
    { label: '10 Minutes', value: 600 },
];

// Expanded sample Remington map to test correct typing. 
const MARATHI_MAP: Record<string, string> = {
    e: 'म', u: 'ह', k: 'ा', j: 'र', '"': 'ष्', '+': '्', v: 'ट', z: '्र',
    y: 'ल', s: 'े', d: 'क', m: 'स', o: 'व',
    // Add full dictionary later
};

/* -------------------------------------------------------------------------- */
/*  Engine Helpers                                                            */
/* -------------------------------------------------------------------------- */

const formatTime = (sec: number) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function evaluate(typedWords: string[], targetWords: string[], includePartial: boolean) {
    const counted = includePartial ? typedWords : typedWords.slice(0, -1);
    let wrong = 0;
    counted.forEach((w, i) => {
        if (w !== targetWords[i]) wrong += 1;
    });
    return { total: counted.length, wrong };
}

/* -------------------------------------------------------------------------- */
/*  Components                                                                */
/* -------------------------------------------------------------------------- */

function Metric({ label, value, danger = false }: MetricProps) {
    return (
        <div className="flex flex-col items-start leading-tight">
            <span className="text-xs text-muted uppercase tracking-wider">{label}</span>
            <span className={`font-mono text-2xl font-bold tabular-nums ${danger ? 'text-red-600' : 'text-ink'}`}>
                {value}
            </span>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*  Main Page                                                                 */
/* -------------------------------------------------------------------------- */

export default function TypingSimulatorPage() {
    const [phase, setPhase] = useState<'setup' | 'active' | 'result'>('setup');
    const [language, setLanguage] = useState<LanguageKey>('en');
    const [duration, setDuration] = useState<DurationKey>(600);

    const [isLoading, setIsLoading] = useState(false);

    const [input, setInput] = useState('');
    const [keystrokes, setKeystrokes] = useState(0);
    const [elapsed, setElapsed] = useState(0);
    const [result, setResult] = useState<TestResult | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);
    const startRef = useRef<number>(0);

    const lang = LANGUAGES[language];
    const [activeWords, setActiveWords] = useState<string[]>([]);

    // Initialize Intl.Segmenter to safely split Marathi characters without breaking ligatures
    const segmenter = useMemo(() => new Intl.Segmenter(language, { granularity: 'grapheme' }), [language]);

    const typedWords = input.split(' ');
    const currentWordIdx = typedWords.length - 1;
    const chunkStart = Math.floor(currentWordIdx / CHUNK) * CHUNK;
    const visibleWords = activeWords.slice(chunkStart, chunkStart + CHUNK);

    /* ---------------------------- Test Lifecycle ---------------------------- */

    const startTest = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/passages?lang=${language}`);
            const data = await res.json();

            if (data.passage) {
                // Repeat the fetched passage 15 times to make sure it's long enough for the 10-min test
                const multiPassage = Array(15).fill(data.passage).join(' ');
                setActiveWords(multiPassage.split(/\s+/));
            }
        } catch (err) {
            // Fallback if network fails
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

    /* --------------------------- Interceptor ------------------------- */

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (phase !== 'active') return;

        const hasModifier = e.ctrlKey || e.metaKey || e.altKey;
        const isPrintable = e.key.length === 1 && !hasModifier;

        if (language === 'mr' && isPrintable) {
            e.preventDefault();
            const mapped = MARATHI_MAP[e.key];

            if (mapped) {
                setKeystrokes((k) => k + 1);
                setInput((prev) => prev + mapped);
            } else if (e.key === ' ') {
                setKeystrokes((k) => k + 1);
                setInput((prev) => prev + ' ');
            }
            return;
        }

        if (isPrintable || e.key === 'Backspace') {
            if (isPrintable) setKeystrokes((k) => k + 1);
        }
    };

    const blockClipboard = (e: React.ClipboardEvent | React.DragEvent) => e.preventDefault();

    /* ------------------------------ Derived Values --------------------------- */

    const remaining = duration - elapsed;
    const live = evaluate(typedWords, activeWords, false);
    const liveError = live.total ? (live.wrong / live.total) * 100 : 0;
    const liveWpm = keystrokes / 5 / (Math.max(elapsed, 1) / 60);

    /* ---------------------------------- UI Renderers ------------------------- */

    const renderWord = (targetWord: string, typedWord: string | undefined, isActive: boolean, wordIdx: number) => {
        // We split using graphemes so complex Marathi characters (like ष्ट्र) stay together
        const tChars = Array.from(segmenter.segment(targetWord)).map(s => s.segment);
        const uChars = typedWord ? Array.from(segmenter.segment(typedWord)).map(s => s.segment) : [];

        const chars = Math.max(tChars.length, uChars.length);
        const charElements = [];

        for (let i = 0; i < chars; i++) {
            const tChar = tChars[i];
            const uChar = uChars[i];

            let cls = 'text-muted/40'; // Untyped
            if (uChar !== undefined) {
                if (!tChar) cls = 'text-red-700 opacity-80'; // Extra typed character
                else if (uChar === tChar) cls = 'text-ink'; // Correct
                else cls = 'text-red-500 bg-red-500/10'; // Incorrect
            }

            const isCaret = isActive && i === uChars.length;

            charElements.push(
                <span key={i} className={`relative ${cls}`}>
                    {isCaret && <span className="absolute -left-[1px] top-0.5 bottom-0.5 w-[2px] bg-brand animate-pulse" />}
                    {tChar || uChar}
                </span>
            );
        }

        const isEndCaret = isActive && uChars.length === tChars.length;

        return (
            <div key={wordIdx} className={`inline-block mr-3 mb-3 text-2xl tracking-wide ${isActive ? '' : ''}`}>
                {charElements}
                {isEndCaret && <span className="absolute w-[2px] h-6 bg-brand animate-pulse mt-1" />}
            </div>
        );
    };

    /* ---------------------------------- Layouts ---------------------------------- */

    if (phase === 'active') {
        return (
            <div
                className="flex min-h-dvh flex-col items-center my-8 bg-background text-ink cursor-text"
                onClick={() => inputRef.current?.focus()}
            >
                <div className="w-full max-w-5xl px-8">

                    <div className="flex items-center justify-between mb-8 opacity-50 transition-opacity hover:opacity-100">
                        <div className="flex gap-8">
                            <Metric label="Time" value={formatTime(remaining)} danger={remaining <= 10} />
                            <Metric label="WPM" value={Math.round(liveWpm)} />
                            <Metric label="Errors" value={`${liveError.toFixed(1)}%`} danger={liveError > ERROR_LIMIT} />
                        </div>

                        <button
                            onClick={() => finishTest((Date.now() - startRef.current) / 1000)}
                            className="flex items-center gap-2 rounded-md border border-slate-300 bg-card px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-slate-100 hover:text-ink"
                        >
                            <Square className="h-4 w-4" />
                            End Test
                        </button>
                    </div>

                    <div className="font-mono relative select-none leading-relaxed">
                        {visibleWords.map((targetWord, i) => {
                            const globalIdx = chunkStart + i;
                            const typedWord = globalIdx <= currentWordIdx ? typedWords[globalIdx] : undefined;
                            const isActive = globalIdx === currentWordIdx;
                            return renderWord(targetWord, typedWord, isActive, globalIdx);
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
                        {qualified ? (
                            <CheckCircle2 className="h-8 w-8 text-green-600" />
                        ) : (
                            <XCircle className="h-8 w-8 text-red-600" />
                        )}
                        <h1 className="text-3xl font-bold tracking-tight">
                            {qualified ? 'Test Qualified' : 'Test Disqualified'}
                        </h1>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
                        <Metric label="WPM" value={Math.round(result.net)} />
                        <Metric label="Accuracy" value={`${(100 - result.errorPct).toFixed(1)}%`} danger={!qualified} />
                        <Metric label="Keystrokes" value={result.keys} />
                        <Metric label="Bad Words" value={result.wrong} />
                    </div>

                    <button
                        onClick={() => setPhase('setup')}
                        className="flex items-center gap-2 rounded-md bg-ink px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ink/80"
                    >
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
                            <label className="mb-1.5 block text-xs font-semibold uppercase text-muted tracking-wider">
                                Language
                            </label>
                            <div className="relative">
                                <select
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value as LanguageKey)}
                                    className="w-full appearance-none rounded-md border border-slate-200 bg-card py-2.5 pl-3 pr-10 text-sm font-medium outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                                >
                                    {Object.entries(LANGUAGES).map(([key, l]) => (
                                        <option key={key} value={key}>{l.label} ({l.targetWpm} WPM)</option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase text-muted tracking-wider">
                                Duration
                            </label>
                            <div className="relative">
                                <select
                                    value={duration}
                                    onChange={(e) => setDuration(Number(e.target.value) as DurationKey)}
                                    className="w-full appearance-none rounded-md border border-slate-200 bg-card py-2.5 pl-3 pr-10 text-sm font-medium outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                                >
                                    {DURATIONS.map((d) => (
                                        <option key={d.value} value={d.value}>{d.label}</option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={startTest}
                        className="flex w-full items-center justify-center gap-2 rounded-md bg-brand py-3 text-sm font-semibold text-white transition-all hover:bg-brand/90 hover:shadow-md"
                    >
                        <Play className="h-4 w-4 fill-current" />
                        Begin Assessment
                    </button>
                </div>
            </div>
            <div className="mt-12 opacity-50"><AdSpace type="bottom" /></div>
            {/* Place this directly below your Typing Simulator tool container */}
            <section className="mt-16 max-w-4xl mx-auto prose prose-slate dark:prose-invert">
                <h2 className="text-2xl font-bold border-b pb-2">MPSC Typing Skill Test: Rules & Calculation Methodology</h2>
                <p>
                    The MPSC Tax Assistant and Clerk-Typist examinations require candidates to pass a rigorous typing skill test.
                    Unlike standard online typing games, the official exam focuses heavily on accuracy and follows strict evaluation criteria.
                </p>
                {/* line gap */}
                <div className="h-4"></div>

                <h3 className="text-lg font-semibold">Speed and Keyboard Layout Requirements</h3>
                <ul>
                    <li><strong>English Typing:</strong> Minimum speed of 40 Words Per Minute (WPM).</li>
                    <li><strong>Marathi Typing:</strong> Minimum speed of 30 Words Per Minute (WPM).</li>
                    <li><strong>Keyboard Layout:</strong> The Marathi typing test mandates the use of the <strong>Remington Unicode</strong> keyboard layout. Standard phonetic typing is not allowed.</li>
                </ul>
                {/* line gap */}
                <div className="h-4"></div>
                <h3 className="text-lg font-semibold">The 7% Error Threshold (Disqualification Rule)</h3>
                <p>
                    The most critical aspect of the MPSC typing test is the error limit. Candidates are permitted a maximum error margin
                    of <strong>7%</strong>. If your total mistakes exceed 7% of the total words typed, you are immediately disqualified,
                    regardless of how high your Gross WPM is. Accuracy must always be prioritized over raw speed.
                </p>
                {/* line gap */}
                <div className="h-4"></div>
                <h3 className="text-lg font-semibold">How MPSC Calculates WPM</h3>
                <p>Official government typing assessments calculate speed based on character strokes rather than visual words:</p>
                <ul>
                    <li><strong>1 Word = 5 Keystrokes:</strong> Every 5 characters (including spaces) is counted as one standard word.</li>
                    <li><strong>Gross WPM:</strong> (Total Keystrokes / 5) / Total Time in Minutes.</li>
                    <li><strong>Net WPM (Actual Speed):</strong> Gross WPM - (Total Errors / Total Time in Minutes).</li>
                </ul>
                {/* line gap */}
                <div className="h-4"></div>
                <h3 className="text-lg font-semibold">Common Mistakes During the Exam</h3>
                <p>
                    Aspirants often fail because they lose track of the passage line, resulting in skipped lines (which counts as massive errors).
                    Additionally, hitting the backspace key excessively reduces your gross keystrokes. It is highly recommended to practice
                    in a distraction-free, exam-like UI rather than highly gamified typing platforms.
                </p>
            </section>
        </div>
    );
}