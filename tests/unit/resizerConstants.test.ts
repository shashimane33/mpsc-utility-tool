import { describe, it, expect } from 'vitest';
import {
  ACCEPTED_TYPES,
  MAX_INPUT_BYTES,
  MIN_TARGET_KB,
  MAX_TARGET_KB,
  MIN_QUALITY,
  SEARCH_STEPS,
  MAX_SHRINKS,
  MIN_DIMENSION,
  CUSTOM_MAX_EDGE,
  PICA_OPTIONS,
  EXAMS,
  DEFAULT_PRESET_ID,
  MIN_DIM_PX,
  MAX_DIM_PX,
  PRESETS,
} from '@/utils/resizerConstants';
import {
  aspectOf,
  parseSize,
  formatBytes,
  pixelsToCm,
  getErrorMessage,
} from '@/utils/resizerEngine';
import type { PresetId } from '@/types/resizer';

describe('resizerConstants', () => {
  it('defines supported image MIME types, exams, and default preset', () => {
    expect(ACCEPTED_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect(EXAMS).toEqual(['MPSC', 'UPSC']);
    expect(DEFAULT_PRESET_ID).toBe('mpsc-photo');
    expect(PRESETS[DEFAULT_PRESET_ID]).toBeDefined();
  });

  it('defines coherent byte, KB, pixel, and compression limits', () => {
    expect(MAX_INPUT_BYTES).toBe(25 * 1024 * 1024);
    expect(MIN_TARGET_KB).toBe(5);
    expect(MAX_TARGET_KB).toBe(5000);
    expect(MIN_TARGET_KB).toBeLessThan(MAX_TARGET_KB);

    expect(MIN_DIM_PX).toBe(20);
    expect(MAX_DIM_PX).toBe(4000);
    expect(MIN_DIM_PX).toBeLessThan(MAX_DIM_PX);

    expect(MIN_QUALITY).toBeGreaterThan(0);
    expect(MIN_QUALITY).toBeLessThan(1);
    expect(SEARCH_STEPS).toBeGreaterThan(0);
    expect(MAX_SHRINKS).toBeGreaterThan(0);
    expect(MIN_DIMENSION).toBeGreaterThanOrEqual(MIN_DIM_PX);
    expect(CUSTOM_MAX_EDGE).toBeGreaterThan(MIN_DIMENSION);
    expect(PICA_OPTIONS).toEqual({
      unsharpAmount: 80,
      unsharpRadius: 0.6,
      unsharpThreshold: 2,
    });
  });

  it('specifies exact MPSC and UPSC photo/signature preset dimensions and KB limits', () => {
    expect(PRESETS['mpsc-photo']).toEqual({
      id: 'mpsc-photo',
      exam: 'MPSC',
      label: 'MPSC Photo',
      width: 275,
      height: 354,
      minKB: 20,
      maxKB: 50,
    });

    expect(PRESETS['mpsc-signature']).toEqual({
      id: 'mpsc-signature',
      exam: 'MPSC',
      label: 'MPSC Signature',
      width: 275,
      height: 118,
      minKB: 10,
      maxKB: 20,
    });

    expect(PRESETS['upsc-photo']).toEqual({
      id: 'upsc-photo',
      exam: 'UPSC',
      label: 'UPSC Photo',
      width: 350,
      height: 450,
      minKB: 0,
      maxKB: 200,
    });

    expect(PRESETS['upsc-signature']).toEqual({
      id: 'upsc-signature',
      exam: 'UPSC',
      label: 'UPSC Signature',
      width: 500,
      height: 500,
      minKB: 0,
      maxKB: 100,
    });
  });

  it('ensures every preset satisfies global dimension and KB invariants', () => {
    const presetIds: PresetId[] = ['mpsc-photo', 'mpsc-signature', 'upsc-photo', 'upsc-signature'];
    expect(Object.keys(PRESETS)).toEqual(presetIds);

    for (const preset of Object.values(PRESETS)) {
      expect(EXAMS).toContain(preset.exam);
      expect(preset.width).toBeGreaterThanOrEqual(MIN_DIM_PX);
      expect(preset.width).toBeLessThanOrEqual(MAX_DIM_PX);
      expect(preset.height).toBeGreaterThanOrEqual(MIN_DIM_PX);
      expect(preset.height).toBeLessThanOrEqual(MAX_DIM_PX);
      expect(preset.minKB).toBeGreaterThanOrEqual(0);
      expect(preset.maxKB).toBeGreaterThanOrEqual(preset.minKB);
      expect(preset.maxKB).toBeLessThanOrEqual(MAX_TARGET_KB);
    }
  });
});

describe('resizerEngine pure helpers', () => {
  it('computes aspect ratio from dimensions', () => {
    expect(aspectOf({ width: 500, height: 500 })).toBe(1);
    expect(aspectOf(PRESETS['mpsc-photo'])).toBeCloseTo(275 / 354, 5);
  });

  it('parses valid integer dimensions within [MIN_DIM_PX, MAX_DIM_PX] and rejects invalid ones', () => {
    expect(parseSize('20', '4000')).toEqual({ width: 20, height: 4000 });
    expect(parseSize('275', '354')).toEqual({ width: 275, height: 354 });
    expect(parseSize('19', '200')).toBeNull();
    expect(parseSize('200', '4001')).toBeNull();
    expect(parseSize('200.5', '200')).toBeNull();
    expect(parseSize('', '200')).toBeNull();
    expect(parseSize('abc', '200')).toBeNull();
  });

  it('formats byte counts into B, KB, and MB', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1024)).toBe('1.00 KB');
    expect(formatBytes(5 * 1024)).toBe('5.00 KB');
    expect(formatBytes(10 * 1024)).toBe('10.0 KB');
    expect(formatBytes(50 * 1024)).toBe('50.0 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.00 MB');
    expect(formatBytes(MAX_INPUT_BYTES)).toBe('25.00 MB');
  });

  it('converts pixel dimensions to cm at 200 DPI', () => {
    expect(pixelsToCm(200, 200)).toEqual({ widthCm: '2.5', heightCm: '2.5' });
    expect(pixelsToCm(275, 354)).toEqual({ widthCm: '3.5', heightCm: '4.5' });
  });

  it('extracts Error message or falls back cleanly', () => {
    expect(getErrorMessage(new Error('Invalid file'), 'Fallback')).toBe('Invalid file');
    expect(getErrorMessage(new Error(''), 'Fallback')).toBe('Fallback');
    expect(getErrorMessage('string err', 'Fallback')).toBe('Fallback');
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
  });
});
