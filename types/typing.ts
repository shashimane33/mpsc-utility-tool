export type LanguageKey = 'en' | 'mr';
export type DurationKey = 180 | 300 | 600;

export interface TestResult {
    gross: number;
    net: number;
    keys: number;
    errorPct: number;
    wrong: number;
    total: number;
}