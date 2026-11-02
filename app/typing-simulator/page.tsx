'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ActiveWordHelper from '@/components/ActiveWordHelper';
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

const MARATHI_MAP: Record<string, string> = {
    // Lowercase (Base Characters)
    'a': 'ं', 'b': 'इ', 'c': 'ब', 'd': 'क', 'e': 'म', 'f': 'ि', 'g': 'ह',
    'h': 'ी', 'i': 'प', 'j': 'र', 'k': 'ा', 'l': 'स', 'm': 'उ', 'n': 'द',
    'o': 'व', 'p': 'च', 'q': 'ु', 'r': 'त', 's': 'े', 't': 'ज', 'u': 'न',
    'v': 'अ', 'w': 'ू', 'x': 'ग', 'y': 'ल', 'z': '्र',

    // Uppercase (Shift - Half Characters & Hard Consonants)
    'A': 'ँ', 'B': 'ठ', 'C': 'छ', 'D': 'क्', 'E': 'म्', 'F': 'थ्', 'G': 'ळ',
    'H': 'भ्', 'I': 'प्', 'J': 'श्र', 'K': 'ज्ञ', 'L': 'स्', 'M': 'ड', 'N': 'छ',
    'O': 'व्', 'P': 'च्', 'Q': 'फ', 'R': 'त्', 'S': 'ै', 'T': 'ज्', 'U': 'न्',
    'V': 'ट', 'W': 'ॅ', 'X': 'ग्', 'Y': 'ल्', 'Z': 'र्',

    // Symbols & Special Keys (Corrected against chart)
    '`': 'त्र', '~': 'ऋ', '-': '-', '_': 'ः', '=': 'ृ', '+': '्',
    '[': 'ख्', '{': 'क्ष्', ']': ',', '}': 'द्व',
    ';': 'य', ':': 'रू', "'": 'श्', '"': 'ष्',
    ',': 'ए', '<': 'ढ', '.': 'ण्', '>': 'झ', '/': 'ध्', '?': 'घ्'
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

    const typedWords = input.split(' ');
    const currentWordIdx = typedWords.length - 1;
    const chunkStart = Math.floor(currentWordIdx / CHUNK) * CHUNK;
    const visibleWords = activeWords.slice(chunkStart, chunkStart + CHUNK);
    const activeWord = activeWords[currentWordIdx];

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

            if (mapped || e.key === 'f') {
                setKeystrokes((k) => k + 1);
                setInput((prev) => {
                    // RULE 1: Resolve dangling Velanti (tagged with \uE000)
                    if (prev.endsWith('\uE000')) {
                        if (mapped && ['ा', 'े', 'ै', 'ो', 'ौ', 'ं', 'ः', '्'].includes(mapped)) {
                            // If they type a matra instead of a consonant next, just resolve it normally
                            return prev.slice(0, -1) + 'ि' + mapped;
                        }
                        // It's a consonant! Swap them cleanly.
                        return prev.slice(0, -1) + mapped + 'ि';
                    }

                    // If user types 'f' (Velanti), insert our hidden tracker instead of a permanent 'ि'
                    if (e.key === 'f') return prev + '\uE000';

                    if (!mapped) return prev;

                    // RULE 2: Composite Matras (ो, ौ)
                    if (prev.endsWith('ा') && mapped === 'े') return prev.slice(0, -1) + 'ो';
                    if (prev.endsWith('ा') && mapped === 'ै') return prev.slice(0, -1) + 'ौ';

                    // RULE 3: Composite 'Aa' Vowel (आ)
                    if (prev.endsWith('अ') && mapped === 'ा') return prev.slice(0, -1) + 'आ';

                    // RULE 4: Completing Half-Characters
                    if (prev.endsWith('्') && mapped === 'ा') return prev.slice(0, -1);

                    return prev + mapped;
                });
            } else if (e.key === ' ') {
                setKeystrokes((k) => k + 1);
                // If they hit space while a velanti is dangling, convert it safely
                setInput((prev) => prev.replace(/\uE000$/, 'ि') + ' ');
            }
            return;
        }

        if (isPrintable || e.key === 'Backspace') {
            if (isPrintable) setKeystrokes((k) => k + 1);
            // Native Backspace deletes the hidden marker smoothly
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
        // 1. INACTIVE WORDS (Past or Future)
        if (!isActive) {
            let cls = 'text-muted/40';
            if (typedWord !== undefined) {
                cls = typedWord === targetWord ? 'text-ink' : 'text-red-500 bg-red-500/10 rounded-sm';
            }
            return (
                <div key={wordIdx} className={`inline-block mr-3 mb-3 text-2xl tracking-wide ${cls}`}>
                    {targetWord}
                </div>
            );
        }

        // 2. ACTIVE WORD
        // Convert the hidden Velanti marker back to 'ि' just for visual rendering
        const typed = (typedWord || '').replace(/\uE000/g, 'ि');

        // Calculate exact string match length
        let matchLen = 0;
        for (let i = 0; i < typed.length; i++) {
            if (typed[i] === targetWord[i]) matchLen++;
            else break;
        }

        const correctPart = targetWord.slice(0, matchLen);
        const wrongPart = typed.slice(matchLen);
        const remainingPart = targetWord.slice(typed.length);

        return (
            <div key={wordIdx} className="inline-block mr-3 mb-3 text-2xl tracking-wide">
                {/* Correctly typed portion stays joined */}
                <span className="text-ink">{correctPart}</span>

                {/* Incorrectly typed portion */}
                {wrongPart.length > 0 && (
                    <span className="text-red-500 bg-red-500/10 rounded-sm">{wrongPart}</span>
                )}

                {/* Blinking Caret */}
                <span
                    className="inline-block w-[2px] h-[1.1em] bg-brand animate-pulse align-middle -mx-[1px]"
                    style={{ marginBottom: '2px' }}
                />

                {/* Untyped portion */}
                <span className="text-muted/40">{remainingPart}</span>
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
                    {/* Dynamic Cheat Code appears exactly above the typing box */}
                    <ActiveWordHelper activeWord={activeWord} language={language} />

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
            <section className="mt-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <h2 className="text-3xl font-extrabold text-foreground mb-4">
                        MPSC Typing Skill Test: Rules & Calculation
                    </h2>
                    <p className="text-muted-foreground max-w-2xl mx-auto">
                        The MPSC Tax Assistant and Clerk-Typist examinations require passing a rigorous typing test.
                        Unlike standard online games, the official exam heavily penalizes inaccuracies.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8 mb-8">
                    {/* Speed & Layout Card */}
                    <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
                        <h3 className="text-xl font-bold text-foreground mb-6">Speed & Layout Requirements</h3>
                        <ul className="space-y-4 text-muted-foreground text-sm">
                            <li className="flex items-center justify-between border-b border-border pb-2">
                                <span>English Typing Minimum</span>
                                <strong className="text-foreground">40 WPM</strong>
                            </li>
                            <li className="flex items-center justify-between border-b border-border pb-2">
                                <span>Marathi Typing Minimum</span>
                                <strong className="text-foreground">30 WPM</strong>
                            </li>
                            <li className="pt-2">
                                <strong className="text-foreground block mb-1">Mandatory Keyboard Layout:</strong>
                                The Marathi typing test strictly mandates the use of the <span className="font-semibold text-primary">Remington Unicode</span> layout. Standard phonetic typing is strictly prohibited.
                            </li>
                        </ul>
                    </div>

                    {/* The 7% Disqualification Card */}
                    <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-8 shadow-sm">
                        <h3 className="text-xl font-bold text-destructive flex items-center mb-4">
                            <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                            The 7% Disqualification Rule
                        </h3>
                        <p className="text-sm text-foreground/80 leading-relaxed mb-4">
                            The most critical aspect of the MPSC typing test is the strict error limit. Candidates are permitted a maximum error margin of <strong>7%</strong>.
                        </p>
                        <p className="text-sm font-medium text-destructive-foreground">
                            If your total mistakes exceed 7% of the total words typed, you are immediately disqualified, regardless of how high your Gross WPM is. Accuracy beats raw speed.
                        </p>
                    </div>
                </div>

                {/* WPM Calculation Methodology */}
                <div className="bg-secondary/30 border border-border rounded-2xl p-8 mb-8">
                    <h3 className="text-xl font-bold text-foreground mb-6">How MPSC Calculates WPM</h3>
                    <div className="grid sm:grid-cols-3 gap-6">
                        <div className="bg-background p-4 rounded-lg border border-border">
                            <div className="text-sm text-muted-foreground mb-1">Standard Word Definition</div>
                            <div className="font-mono text-primary font-bold">1 Word = 5 Keystrokes</div>
                            <div className="text-xs text-muted-foreground mt-2">Includes spaces and punctuation.</div>
                        </div>
                        <div className="bg-background p-4 rounded-lg border border-border">
                            <div className="text-sm text-muted-foreground mb-1">Gross WPM</div>
                            <div className="font-mono text-primary font-bold">(Keys ÷ 5) ÷ Minutes</div>
                            <div className="text-xs text-muted-foreground mt-2">Your total raw speed.</div>
                        </div>
                        <div className="bg-background p-4 rounded-lg border border-border">
                            <div className="text-sm text-muted-foreground mb-1">Net WPM (Final Score)</div>
                            <div className="font-mono text-primary font-bold">Gross WPM - Errors</div>
                            <div className="text-xs text-muted-foreground mt-2">Deductions applied per minute.</div>
                        </div>
                    </div>
                </div>

                {/* Common Mistakes */}
                <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-3">Common Exam Pitfalls</h3>
                    <p className="text-sm text-muted-foreground">
                        Aspirants frequently fail by losing their place in the physical passage, resulting in skipped lines—which counts as a massive, unrecoverable block of errors. Additionally, relying heavily on the backspace key drastically reduces your gross keystrokes. Practice in a rigid, distraction-free UI to build muscle memory for continuous forward typing.
                    </p>
                </div>
            </section>

        </div>
    );
}