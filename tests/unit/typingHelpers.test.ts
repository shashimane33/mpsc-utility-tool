import { describe, it, expect } from 'vitest';
import { formatTime, evaluate } from '@/utils/typingHelpers';
import { ERROR_LIMIT, CHUNK, LANGUAGES, DURATIONS, MARATHI_MAP } from '@/utils/typingConstants';

describe('formatTime', () => {
  it('formats zero and negative values as 00:00', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-1)).toBe('00:00');
    expect(formatTime(-125.4)).toBe('00:00');
  });

  it('rounds fractional seconds up using Math.ceil', () => {
    expect(formatTime(0.1)).toBe('00:01');
    expect(formatTime(59.2)).toBe('01:00');
    expect(formatTime(60.0)).toBe('01:00');
  });

  it('formats standard typing durations and multi-digit minutes', () => {
    expect(formatTime(9)).toBe('00:09');
    expect(formatTime(59)).toBe('00:59');
    expect(formatTime(180)).toBe('03:00');
    expect(formatTime(300)).toBe('05:00');
    expect(formatTime(600)).toBe('10:00');
    expect(formatTime(3661)).toBe('61:01');
  });
});

describe('evaluate', () => {
  it('handles empty typedWords array', () => {
    expect(evaluate([], ['alpha', 'beta'], false)).toEqual({ total: 0, wrong: 0 });
    expect(evaluate([], ['alpha', 'beta'], true)).toEqual({ total: 0, wrong: 0 });
  });

  it('treats initial empty string input as 0 words when includePartial is false', () => {
    expect(evaluate([''], ['alpha', 'beta'], false)).toEqual({ total: 0, wrong: 0 });
    expect(evaluate([''], ['alpha', 'beta'], true)).toEqual({ total: 1, wrong: 1 });
  });

  it('excludes the active last word when includePartial is false', () => {
    const typed = ['alpha', 'beta', 'gam'];
    const target = ['alpha', 'beta', 'gamma'];

    expect(evaluate(typed, target, false)).toEqual({ total: 2, wrong: 0 });
    expect(evaluate(typed, target, true)).toEqual({ total: 3, wrong: 1 });
  });

  it('counts all mismatches accurately including words past targetWords length', () => {
    expect(evaluate(['a', 'x', 'c', 'extra'], ['a', 'b', 'c'], true)).toEqual({
      total: 4,
      wrong: 2,
    });
    expect(evaluate(['x', 'y'], ['a', 'b'], true)).toEqual({ total: 2, wrong: 2 });
  });

  it('returns zero wrong when all counted words match', () => {
    expect(evaluate(['महाराष्ट्र', 'लोकसेवा'], ['महाराष्ट्र', 'लोकसेवा'], true)).toEqual({
      total: 2,
      wrong: 0,
    });
  });
});

describe('typingConstants', () => {
  it('defines MPSC target speeds, error limit, and durations', () => {
    expect(ERROR_LIMIT).toBe(7);
    expect(CHUNK).toBe(30);
    expect(LANGUAGES.en.targetWpm).toBe(40);
    expect(LANGUAGES.mr.targetWpm).toBe(30);
    expect(DURATIONS.map((d) => d.value)).toEqual([180, 300, 600]);
  });

  it('maps core Marathi Remington keys in MARATHI_MAP', () => {
    expect(MARATHI_MAP['d']).toBe('क');
    expect(MARATHI_MAP['f']).toBe('ि');
    expect(MARATHI_MAP['K']).toBe('ज्ञ');
  });
});
