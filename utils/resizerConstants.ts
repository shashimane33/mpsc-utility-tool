import { PresetId, Preset } from '@/types/resizer';

export const ACCEPTED_TYPES: string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const MIN_TARGET_KB = 5;
export const MAX_TARGET_KB = 5000;

export const MIN_QUALITY = 0.05; 
export const SEARCH_STEPS = 9; 
export const MAX_SHRINKS = 10; 
export const MIN_DIMENSION = 48; 
export const CUSTOM_MAX_EDGE = 1600; 

export const PICA_OPTIONS = { unsharpAmount: 80, unsharpRadius: 0.6, unsharpThreshold: 2 };

export const EXAMS = ['MPSC', 'UPSC'] as const;
export const DEFAULT_PRESET_ID: PresetId = 'mpsc-photo';
export const MIN_DIM_PX = 20;
export const MAX_DIM_PX = 4000;

export const PRESETS: Record<PresetId, Preset> = {
  'mpsc-photo': { id: 'mpsc-photo', exam: 'MPSC', label: 'MPSC Photo', maxKB: 50, minKB: 20, width: 275, height: 354 },
  'mpsc-signature': { id: 'mpsc-signature', exam: 'MPSC', label: 'MPSC Signature', maxKB: 20, minKB: 10, width: 275, height: 118 },
  'upsc-photo': { id: 'upsc-photo', exam: 'UPSC', label: 'UPSC Photo', maxKB: 200, minKB: 0, width: 350, height: 450 },
  'upsc-signature': { id: 'upsc-signature', exam: 'UPSC', label: 'UPSC Signature', maxKB: 100, minKB: 0, width: 500, height: 500 },
};