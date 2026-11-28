import { describe, it, expect } from 'vitest';
import { getRemingtonKeystrokes } from '@/utils/remingtonMapper';

describe('getRemingtonKeystrokes', () => {
  it('returns an empty array for empty input or only zero-width characters', () => {
    expect(getRemingtonKeystrokes('')).toEqual([]);
    expect(getRemingtonKeystrokes('\u200B\u200C\u200D\uFEFF')).toEqual([]);
  });

  it('strips zero-width characters embedded inside Devanagari words', () => {
    expect(getRemingtonKeystrokes('क\u200Dम\u200Bल')).toEqual(['d', 'e', 'y']);
  });

  it('maps single-codepoint vowels and multi-key vowel combinations', () => {
    expect(getRemingtonKeystrokes('अ')).toEqual(['v']);
    expect(getRemingtonKeystrokes('आ')).toEqual(['v', 'k']);
    expect(getRemingtonKeystrokes('इ')).toEqual(['b']);
    expect(getRemingtonKeystrokes('ई')).toEqual(['b', 'Shift + z']);
    expect(getRemingtonKeystrokes('उ')).toEqual(['m']);
    expect(getRemingtonKeystrokes('ऊ')).toEqual(['m', 'a']);
    expect(getRemingtonKeystrokes('ए')).toEqual([',']);
    expect(getRemingtonKeystrokes('ऐ')).toEqual([',', 'Shift + s']);
    expect(getRemingtonKeystrokes('ओ')).toEqual(['v', 'k', 's']);
    expect(getRemingtonKeystrokes('औ')).toEqual(['v', 'k', 'Shift + s']);
    expect(getRemingtonKeystrokes('ऑ')).toEqual(['v', 'k', 'Shift + w']);
  });

  it('formats uppercase keys and special shift symbols for display', () => {
    expect(getRemingtonKeystrokes('ळ')).toEqual(['Shift + g']);
    expect(getRemingtonKeystrokes('घ')).toEqual(['Shift + /', 'k']);
    expect(getRemingtonKeystrokes('झ')).toEqual(['Shift + .']);
    expect(getRemingtonKeystrokes('ढ')).toEqual(['Shift + ,']);
    expect(getRemingtonKeystrokes('ष')).toEqual(["Shift + '", 'k']);
    expect(getRemingtonKeystrokes('्')).toEqual(['Shift + =']);
    expect(getRemingtonKeystrokes('ः')).toEqual(['Shift + -']);
  });

  it('reorders short-i matra (ि) before the preceding consonant', () => {
    expect(getRemingtonKeystrokes('कि')).toEqual(['f', 'd']);
    expect(getRemingtonKeystrokes('किं')).toEqual(['f', 'd', 'a']);
    expect(getRemingtonKeystrokes('मराठी')).toEqual(['e', 'j', 'k', 'Shift + b', 'h']);
  });

  it('maps multi-codepoint sequences according to code-point iteration', () => {
    expect(getRemingtonKeystrokes('अं')).toEqual(['v', 'a']);
    expect(getRemingtonKeystrokes('अः')).toEqual(['v', 'Shift + -']);
    // 'क्ष' decomposes into 'क' + '्' + 'ष' when iterated per code point
    expect(getRemingtonKeystrokes('क्ष')).toEqual(['d', 'Shift + =', "Shift + '", 'k']);
  });

  it('passes unmapped characters (ASCII, digits, spaces) through unchanged', () => {
    expect(getRemingtonKeystrokes('ab 12.')).toEqual(['a', 'b', ' ', '1', '2', '.']);
  });
});
