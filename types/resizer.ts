import type { Crop, PixelCrop } from 'react-image-crop';

export type PresetId = 'mpsc-photo' | 'mpsc-signature' | 'upsc-photo' | 'upsc-signature';
export type ActivePresetId = PresetId | 'custom';

export interface Size {
  width: number;
  height: number;
}

export interface Preset extends Size {
  id: PresetId;
  exam: 'MPSC' | 'UPSC';
  label: string;
  maxKB: number;
  minKB: number; 
}

export interface SourceImage {
  file: File;
  url: string;
  width: number;
  height: number;
}

export type ImageSource = HTMLImageElement | HTMLCanvasElement;

export interface Plan {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  outW: number;
  outH: number;
}

export type QualityResult =
  | { ok: true; blob: Blob; quality: number }
  | { ok: false; minSize: number };

export interface ProcessedImage {
  blob: Blob;
  size: number;
  quality: number;
  width: number;
  height: number;
  reduced: boolean;
}

export interface ResultState extends ProcessedImage {
  url: string;
  presetId: ActivePresetId;
  targetKB: number;
}