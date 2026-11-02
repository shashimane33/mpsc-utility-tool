import { LanguageKey, DurationKey } from '@/types/typing';

export const ERROR_LIMIT = 7;
export const CHUNK = 30;

export const LANGUAGES: Record<LanguageKey, { label: string; short: string; targetWpm: number; passage: string }> = {
    en: {
        label: 'English',
        short: 'English',
        targetWpm: 40,
        passage: 'typing is a skill that improves with steady practice keep your eyes on the screen place your fingers on the home row and press each key with a light and even touch accuracy matters more than raw speed because every incorrect word counts against you take a deep breath stay calm and let a steady rhythm carry you',
    },
    mr: {
        label: 'Marathi',
        short: 'Marathi',
        targetWpm: 30,
        passage: 'महाराष्ट्र लोकसेवा आयोगाच्या परीक्षेसाठी टंकलेखनाचा सराव नियमित करणे आवश्यक आहे वेग आणि अचूकता या दोन्ही गोष्टी महत्त्वाच्या आहेत दररोज थोडा सराव केल्यास यश नक्की मिळते',
    },
};

export const DURATIONS: { label: string; value: DurationKey }[] = [
    { label: '3 Minutes', value: 180 },
    { label: '5 Minutes', value: 300 },
    { label: '10 Minutes', value: 600 },
];

export const MARATHI_MAP: Record<string, string> = {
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