'use client';

import { useEffect, useRef, useState } from 'react';
import type Pica from 'pica';
import { Upload, Download, RotateCcw, RefreshCw, Check, Info, X } from 'lucide-react';
import type { DragEvent, SyntheticEvent } from 'react';
import ReactCrop, {
  centerCrop,
  convertToPixelCrop,
  makeAspectCrop,
  PercentCrop,
  type Crop,
  type PixelCrop,
} from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { AdSpace } from '@/components/AdSpace';

/* ────────────────────────────────────────────────────────────────────────────
 * Types
 * ──────────────────────────────────────────────────────────────────────────── */

type PresetId = 'photo' | 'signature';
type ActivePresetId = PresetId | 'custom';

interface Box {
  w: number;
  h: number;
}

interface Preset {
  id: PresetId;
  label: string;
  kb: number;
  minKB: number;
  crop?: Box; // exact output size, source is cropped to this ratio
  fit?: Box; // maximum output size, source is never upscaled
  summary: string;
}

interface SourceImage {
  file: File;
  url: string;
  width: number;
  height: number;
}

interface Plan {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  outW: number;
  outH: number;
}

type QualityResult =
  | { ok: true; blob: Blob; quality: number }
  | { ok: false; minSize: number };

interface ProcessedImage {
  blob: Blob;
  size: number;
  quality: number;
  width: number;
  height: number;
  reduced: boolean;
}

interface ResultState extends ProcessedImage {
  url: string;
  presetId: ActivePresetId;
  targetKB: number;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Constants
 * ──────────────────────────────────────────────────────────────────────────── */

const ACCEPTED_TYPES: string[] = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_INPUT_BYTES = 25 * 1024 * 1024; // refuse files over 25 MB
const MIN_TARGET_KB = 5;
const MAX_TARGET_KB = 5000;

const MIN_QUALITY = 0.05; // lowest JPEG quality we will ever use
const SEARCH_STEPS = 9; // binary search iterations (precision ≈ 0.002)
const MAX_SHRINKS = 10; // how many times we may reduce dimensions as a last resort
const MIN_DIMENSION = 48; // never shrink an image below this many px
const CUSTOM_MAX_EDGE = 1600; // custom mode: cap the longest edge before compressing

const PICA_OPTIONS = { unsharpAmount: 80, unsharpRadius: 0.6, unsharpThreshold: 2 };

const PRESETS: Record<PresetId, Preset> = {
  photo: {
    id: 'photo',
    label: 'MPSC Photo',
    kb: 50,
    minKB: 20,
    // 3.5 cm × 4.5 cm at 200 DPI → 276 × 354 px
    crop: { w: 276, h: 354 },
    summary: '3.5 × 4.5 cm (276 × 354 px). Cropped to fit.',
  },
  signature: {
    id: 'signature',
    label: 'MPSC Signature',
    kb: 20,
    minKB: 10,
    fit: { w: 600, h: 240 },
    summary: 'Scaled to fit within 600 × 240 px.',
  },
};

const CUSTOM_SUMMARY = `Keeps your proportions. Scaled down to ${CUSTOM_MAX_EDGE}px if larger.`;
type ImageSource = HTMLImageElement | HTMLCanvasElement;

const PRESET_ASPECT: Record<PresetId, number> = {
  photo: 3.5 / 4.5,
  signature: 3 / 1,
};

/* ────────────────────────────────────────────────────────────────────────────
 * Helpers
 * ──────────────────────────────────────────────────────────────────────────── */

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 2 : 1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getErrorMessage(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

function get2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create a drawing canvas.');
  return ctx;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('This image could not be read. Try a JPG or PNG file.'));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image encoding failed.'))),
      'image/jpeg',
      quality
    );
  });
}

function getSourceSize(src: ImageSource): { width: number; height: number } {
  return src instanceof HTMLImageElement
    ? { width: src.naturalWidth, height: src.naturalHeight }
    : { width: src.width, height: src.height };
}

/** Starting crop box: 90% of the image, centered, locked to `aspect` if given. */
function makeInitialCrop(aspect: number | undefined, width: number, height: number): Crop {
  if (!aspect) return { unit: '%', x: 5, y: 5, width: 90, height: 90 };

  // FIX: Type the seed object strictly as a PercentCrop so 'unit' cannot be undefined
  const seed: PercentCrop =
    width / height > aspect
      ? { unit: '%', x: 0, y: 0, height: 90, width: 0 }
      : { unit: '%', x: 0, y: 0, width: 90, height: 0 };

  return centerCrop(makeAspectCrop(seed, aspect, width, height), width, height);
}

/**
 * Cuts the selected region out of the full-resolution image and returns it
 * on a temporary canvas. `crop` is measured in on-screen pixels, so it is
 * scaled up to the image's real pixels first.
 */
function getCroppedImg(
  image: HTMLImageElement, // full-resolution decoded image (imgRef.current)
  displayed: HTMLImageElement, // the <img> rendered inside <ReactCrop>
  crop: PixelCrop
): HTMLCanvasElement {
  const scaleX = image.naturalWidth / displayed.clientWidth;
  const scaleY = image.naturalHeight / displayed.clientHeight;

  const sx = Math.max(0, Math.round(crop.x * scaleX));
  const sy = Math.max(0, Math.round(crop.y * scaleY));
  const sw = Math.max(1, Math.min(image.naturalWidth - sx, Math.round(crop.width * scaleX)));
  const sh = Math.max(1, Math.min(image.naturalHeight - sy, Math.round(crop.height * scaleY)));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = get2dContext(canvas);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
  return canvas;
}

/**
 * Decide which part of the source to use and what size the output should be.
 *  - photo preset:     crop to the 3.5:4.5 ratio, then scale to exact px
 *  - signature preset: scale down to fit inside the box (never upscale)
 *  - custom:           keep proportions, cap the longest edge
 */
function planOutput(img: ImageSource, preset: Preset | null): Plan {
  const { width: iw, height: ih } = getSourceSize(img);

  if (preset?.crop) {
    const { w, h } = preset.crop;
    const targetRatio = w / h;
    const srcRatio = iw / ih;
    let sw = iw;
    let sh = ih;
    let sx = 0;
    let sy = 0;

    if (srcRatio > targetRatio) {
      // Source is too wide: trim the sides equally.
      sw = Math.round(ih * targetRatio);
      sx = Math.round((iw - sw) / 2);
    } else {
      // Source is too tall: trim mostly from the bottom, since faces sit near the top.
      sh = Math.round(iw / targetRatio);
      sy = Math.round((ih - sh) * 0.25);
    }
    return { sx, sy, sw, sh, outW: w, outH: h };
  }

  const scale = preset?.fit
    ? Math.min(1, preset.fit.w / iw, preset.fit.h / ih)
    : Math.min(1, CUSTOM_MAX_EDGE / Math.max(iw, ih));

  return {
    sx: 0,
    sy: 0,
    sw: iw,
    sh: ih,
    outW: Math.max(1, Math.round(iw * scale)),
    outH: Math.max(1, Math.round(ih * scale)),
  };
}

/**
 * Binary search on JPEG quality to find the HIGHEST quality whose file size
 * is still <= targetBytes.
 *
 * Returns { ok: true, blob, quality } on success, or { ok: false, minSize }
 * when even the lowest quality is too large (the caller must then reduce the
 * pixel dimensions and try again).
 */
async function findBestQuality(
  canvas: HTMLCanvasElement,
  targetBytes: number
): Promise<QualityResult> {
  // 1. Best case: even maximum quality fits under the limit.
  const maxBlob = await canvasToBlob(canvas, 1);
  if (maxBlob.size <= targetBytes) {
    return { ok: true, blob: maxBlob, quality: 1 };
  }

  // 2. Worst case: even minimum quality is too big.
  const minBlob = await canvasToBlob(canvas, MIN_QUALITY);
  if (minBlob.size > targetBytes) {
    return { ok: false, minSize: minBlob.size };
  }

  // 3. Invariant: `lo` always fits, `hi` never fits. Narrow the gap.
  let lo = MIN_QUALITY;
  let hi = 1;
  let bestBlob: Blob = minBlob;
  let bestQuality = MIN_QUALITY;

  for (let i = 0; i < SEARCH_STEPS; i++) {
    const mid = (lo + hi) / 2;
    const blob = await canvasToBlob(canvas, mid);

    if (blob.size <= targetBytes) {
      bestBlob = blob; // fits: remember it, try for higher quality
      bestQuality = mid;
      lo = mid;
    } else {
      hi = mid; // too big: go lower
    }
  }

  return { ok: true, blob: bestBlob, quality: bestQuality };
}

/**
 * Full pipeline: flatten/crop → pica resize → binary-search the quality.
 * If the target is unreachable at the minimum quality, shrink the pixel
 * dimensions and retry.
 */
async function processImage(
  img: ImageSource,
  preset: Preset | null,
  targetBytes: number
): Promise<ProcessedImage> {
  // Loaded on demand so pica never touches the server render.
  const mod = await import('pica');
  // const PicaCtor = ((mod as unknown as { default?: unknown }).default ??
  //   mod) as unknown as typeof Pica;
  const PicaCtor = ((mod as unknown as { default?: unknown }).default ?? mod) as {
    new(options?: { features?: string[] }): {
      resize: (
        from: HTMLImageElement | HTMLCanvasElement,
        to: HTMLCanvasElement,
        options?: { alpha?: boolean; unsharpAmount?: number; unsharpRadius?: number; unsharpThreshold?: number }
      ) => Promise<HTMLCanvasElement>;
      toBlob: (canvas: HTMLCanvasElement, mimeType: string, quality?: number) => Promise<Blob>;
    };
  };

  // Web-worker mode ('ww') is skipped on purpose: it depends on bundler-specific
  // worker packaging, a common source of Next.js build errors. Resizing a
  // photo on the main thread only takes a moment.
  const pica = new PicaCtor({ features: ['js', 'wasm'] });

  const plan = planOutput(img, preset);

  // JPEG has no transparency, so flatten onto white while applying the crop.
  const src = document.createElement('canvas');
  src.width = plan.sw;
  src.height = plan.sh;
  const srcCtx = get2dContext(src);
  srcCtx.fillStyle = '#ffffff';
  srcCtx.fillRect(0, 0, src.width, src.height);
  srcCtx.drawImage(img, plan.sx, plan.sy, plan.sw, plan.sh, 0, 0, plan.sw, plan.sh);

  let w = plan.outW;
  let h = plan.outH;
  let reduced = false;

  for (let attempt = 0; attempt <= MAX_SHRINKS; attempt++) {
    const dest = document.createElement('canvas');
    dest.width = w;
    dest.height = h;

    if (w === src.width && h === src.height) {
      get2dContext(dest).drawImage(src, 0, 0);
    } else {
      // Always resize from the original source, never from a previous result.
      await pica.resize(src, dest, PICA_OPTIONS);
    }

    const found = await findBestQuality(dest, targetBytes);

    if (found.ok) {
      return {
        blob: found.blob,
        size: found.blob.size,
        quality: found.quality,
        width: w,
        height: h,
        reduced,
      };
    }

    // JPEG size scales roughly with pixel count, so jump straight to a
    // sensible smaller size instead of creeping down in tiny steps.
    const ratio = Math.sqrt(targetBytes / found.minSize) * 0.97;
    const factor = Math.min(0.9, Math.max(0.5, ratio));
    w = Math.round(w * factor);
    h = Math.round(h * factor);
    reduced = true;

    if (w < MIN_DIMENSION || h < MIN_DIMENSION) break;
  }

  throw new Error(
    `Couldn't reach ${Math.round(targetBytes / 1024)} KB without making the image unreadable. Try a larger size.`
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Compact requirements strip
 * ──────────────────────────────────────────────────────────────────────────── */

function RequirementsGuide() {
  return (
    <section
      aria-labelledby="requirements-heading"
      className="rounded-xl border border-slate-200 bg-card px-4 py-3 text-sm"
    >
      <div className="flex flex-col gap-1 md:flex-row md:flex-wrap md:items-center md:gap-x-6 md:gap-y-1">
        <h2 id="requirements-heading" className="font-bold text-ink">
          MPSC Requirements Guide
        </h2>
        <p className="text-ink md:border-l md:border-slate-200 md:pl-6">
          <span className="font-bold text-brand">Photo</span> 3.5 × 4.5 cm · 20 KB – 50 KB · JPEG
        </p>
        <p className="text-ink md:border-l md:border-slate-200 md:pl-6">
          <span className="font-bold text-brand">Signature</span> 10 KB – 20 KB · JPEG · Black / blue ink
        </p>
      </div>
      <p className="mt-1 text-xs text-muted">
        Always confirm against the latest official notification.
      </p>
    </section>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Page
 * ──────────────────────────────────────────────────────────────────────────── */

export default function PhotoResizerPage() {
  const [source, setSource] = useState<SourceImage | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [presetId, setPresetId] = useState<ActivePresetId>('photo');
  const [targetKB, setTargetKB] = useState<string>(String(PRESETS.photo.kb));
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const inputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null); // decoded image for the current file

  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(PRESET_ASPECT.photo);
  const cropImgRef = useRef<HTMLImageElement>(null); // the <img> shown inside <ReactCrop>

  const preset: Preset | null = presetId === 'custom' ? null : PRESETS[presetId];
  const view: 'drop' | 'config' | 'done' = result ? 'done' : source ? 'config' : 'drop';

  // Free blob URLs when they are replaced or the page unmounts.
  const sourceUrl = source?.url;
  const resultUrl = result?.url;
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  /* ── Handlers ─────────────────────────────────────────────────────────── */

  async function handleFile(file: File | null | undefined): Promise<void> {
    setError('');
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Unsupported file. Please choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError('That file is larger than 25 MB. Please choose a smaller image.');
      return;
    }

    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      imgRef.current = img;
      setResult(null);
      setSource({ file, url, width: img.naturalWidth, height: img.naturalHeight });
    } catch (e) {
      URL.revokeObjectURL(url);
      setError(getErrorMessage(e, 'This image could not be read.'));
    }
  }

  function openPicker(): void {
    inputRef.current?.click();
  }

  function onDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setIsDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  }

  function choosePreset(id: PresetId): void {
    setPresetId(id);
    setTargetKB(String(PRESETS[id].kb));
    setAspectRatio(PRESET_ASPECT[id]);
    resetCrop(PRESET_ASPECT[id]);
    setError('');
  }

  function onTargetChange(value: string): void {
    setTargetKB(value);
    setPresetId('custom');
    setError('');
    setAspectRatio(undefined);
  }

  function resetCrop(
    aspect: number | undefined,
    el: HTMLImageElement | null = cropImgRef.current
  ): void {
    if (!el) return;
    const next = makeInitialCrop(aspect, el.clientWidth, el.clientHeight);
    setCrop(next);
    // onComplete doesn't fire for programmatic changes, so set it manually.
    setCompletedCrop(convertToPixelCrop(next, el.clientWidth, el.clientHeight));
  }

  function onImageLoad(e: SyntheticEvent<HTMLImageElement>): void {
    const el = e.currentTarget;
    if (crop) {
      // Returning from the result screen: keep the user's selection.
      setCompletedCrop(convertToPixelCrop(crop, el.clientWidth, el.clientHeight));
    } else {
      resetCrop(aspectRatio, el);
    }
  }

  async function handleCompress(): Promise<void> {
    const img = imgRef.current;
    if (isProcessing || !img || !source) return;
    setError('');

    const kb = Number(targetKB);
    if (!Number.isFinite(kb) || kb < MIN_TARGET_KB || kb > MAX_TARGET_KB) {
      setError(`Enter a size between ${MIN_TARGET_KB} and ${MAX_TARGET_KB} KB.`);
      return;
    }

    setIsProcessing(true);
    try {
      // Floor so the output is never even a single byte over the limit.
      let input: ImageSource = img;
      const displayed = cropImgRef.current;
      if (
        completedCrop &&
        completedCrop.width >= 1 &&
        completedCrop.height >= 1 &&
        displayed &&
        displayed.clientWidth > 0
      ) {
        input = getCroppedImg(img, displayed, completedCrop);
      }
      const out = await processImage(input, preset, Math.floor(kb * 1024));
      setResult({ ...out, url: URL.createObjectURL(out.blob), presetId, targetKB: kb });
    } catch (e) {
      setError(getErrorMessage(e, 'Something went wrong while processing the image.'));
    } finally {
      setIsProcessing(false);
    }
  }

  function startOver(): void {
    setResult(null);
    setSource(null);
    setError('');
    setIsProcessing(false);
    setPresetId('photo');
    setTargetKB(String(PRESETS.photo.kb));
    setCrop(undefined);
    setCompletedCrop(null);
    setAspectRatio(PRESET_ASPECT.photo);
    imgRef.current = null;
    if (inputRef.current) inputRef.current.value = ''; // allow re-selecting the same file
  }

  /* ── Derived values for the result screen ─────────────────────────────── */

  const usedPreset: Preset | null =
    result && result.presetId !== 'custom' ? PRESETS[result.presetId] : null;
  const belowMinimum = Boolean(result && usedPreset && result.size < usedPreset.minKB * 1024);
  const changePct =
    result && source ? Math.round((1 - result.size / source.file.size) * 100) : 0;
  const downloadName = source
    ? `${source.file.name.replace(/\.[^.]+$/, '') || 'image'}-${result?.targetKB ?? ''}KB.jpg`
    : 'image.jpg';

  /* ── Render ───────────────────────────────────────────────────────────── */

  return (
    <main
      className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8"
      suppressHydrationWarning
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* ── Main column ─────────────────────────────────────────────── */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              Photo &amp; Signature Resizer
            </h1>
            <p className="mt-0.5 text-sm text-muted">
              Compress to the exact file size your form asks for. Your image never
              leaves your device.
            </p>
          </div>

          {/* Hidden file input, shared by every state */}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />

          {/* ── STATE 1: Dropzone (compact) ──────────────────────────── */}
          {view === 'drop' && (
            <div>
              <div
                role="button"
                tabIndex={0}
                aria-label="Select an image or drop it here"
                onClick={openPicker}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openPicker();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                className={`flex h-56 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand md:h-64 ${isDragging
                  ? 'border-brand bg-orange-50'
                  : 'border-slate-300 bg-card hover:border-brand'
                  }`}
              >
                <Upload className="h-10 w-10 text-brand" strokeWidth={1.5} aria-hidden="true" />
                <p className="mt-3 text-xl font-bold text-ink">
                  Drop your photo or signature here
                </p>
                <span className="mt-4 inline-block rounded-xl bg-brand px-8 py-2.5 text-base font-bold text-white">
                  Select Image
                </span>
                <p className="mt-3 text-xs text-muted">JPG, PNG or WebP, up to 25 MB</p>
              </div>

              {error && (
                <p role="alert" className="mt-2 text-center text-sm font-medium text-red-600">
                  {error}
                </p>
              )}
            </div>
          )}

          {/* ── STATE 2: Configuration (compact) ─────────────────────── */}
          {view === 'config' && source && (
            <section className="grid gap-3 md:grid-cols-[3fr_2fr]">
              {/* Left: preview */}
              <div className="rounded-2xl border border-slate-200 bg-card p-4">
                <div className="flex justify-center rounded-lg bg-slate-50 p-2">
                  <ReactCrop
                    crop={crop}
                    onChange={(_, percentCrop) => setCrop(percentCrop)}
                    onComplete={(pixelCrop) => setCompletedCrop(pixelCrop)}
                    aspect={aspectRatio}
                    minWidth={20}
                    minHeight={20}
                    keepSelection
                    disabled={isProcessing}
                    className="max-h-48 md:max-h-64"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      ref={cropImgRef}
                      src={source.url}
                      alt="Crop preview"
                      onLoad={onImageLoad}
                      className="max-h-48 w-auto object-contain md:max-h-64"
                    />
                  </ReactCrop>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {source.file.name}
                    </p>
                    <p className="text-xs text-muted">
                      {source.width} × {source.height} px · {formatBytes(source.file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startOver}
                    disabled={isProcessing}
                    className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>

              {/* Right: settings */}
              <div className="flex flex-col rounded-2xl border border-slate-200 bg-card p-4">
                <h2 className="text-base font-bold text-ink">Compression settings</h2>

                <p className="mt-3 text-sm font-semibold text-ink">Quick presets</p>
                <div className="mt-1.5 space-y-1.5">
                  {Object.values(PRESETS).map((p) => {
                    const active = presetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={active}
                        disabled={isProcessing}
                        onClick={() => choosePreset(p.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60 ${active
                          ? 'border-brand bg-orange-50 text-ink'
                          : 'border-slate-200 text-ink hover:border-brand'
                          }`}
                      >
                        {p.label}: {p.kb}KB
                        {active && <Check className="h-4 w-4 text-brand" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>

                <label htmlFor="max-kb" className="mt-3 text-sm font-semibold text-ink">
                  Max file size (KB)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="max-kb"
                    type="number"
                    inputMode="numeric"
                    min={MIN_TARGET_KB}
                    max={MAX_TARGET_KB}
                    step={1}
                    value={targetKB}
                    disabled={isProcessing}
                    onChange={(e) => onTargetChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleCompress();
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-card py-2 pl-3 pr-12 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                    KB
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  {preset ? preset.summary : CUSTOM_SUMMARY}
                </p>

                {error && (
                  <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void handleCompress()}
                  disabled={isProcessing}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-base font-bold text-white transition-colors hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" />
                      Processing…
                    </>
                  ) : (
                    'Compress & Resize'
                  )}
                </button>
              </div>
            </section>
          )}

          {/* ── STATE 3: Success (compact) ───────────────────────────── */}
          {view === 'done' && result && source && (
            <section className="grid gap-3 md:grid-cols-[3fr_2fr]">
              {/* Left: final preview */}
              <div className="rounded-2xl border border-slate-200 bg-card p-4">
                <div className="rounded-lg bg-slate-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.url}
                    alt="Resized image preview"
                    className="mx-auto h-48 w-auto max-w-full object-contain md:h-64"
                  />
                </div>
                <p className="mt-3 text-xs text-muted">
                  Final image: {result.width} × {result.height} px, JPEG
                </p>
              </div>

              {/* Right: results */}
              <div className="flex flex-col rounded-2xl border border-slate-200 bg-card p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100">
                    <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-bold text-ink">Your image is ready</h2>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-xs font-semibold text-muted">Before</p>
                    <p className="mt-0.5 text-lg font-bold text-ink">
                      {formatBytes(source.file.size)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-orange-50 p-2.5">
                    <p className="text-xs font-semibold text-muted">After</p>
                    <p className="mt-0.5 text-lg font-bold text-brand">
                      {formatBytes(result.size)}
                    </p>
                  </div>
                </div>
                <p className="mt-1.5 text-center text-xs text-muted">
                  {changePct >= 0
                    ? `${changePct}% smaller`
                    : `${Math.abs(changePct)}% larger`}{' '}
                  · limit {result.targetKB} KB · quality {Math.round(result.quality * 100)}%
                </p>

                {result.reduced && (
                  <p className="mt-2 flex gap-2 rounded-lg bg-slate-50 p-2 text-xs text-ink">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    Scaled down to {result.width} × {result.height} px to fit within{' '}
                    {result.targetKB} KB.
                  </p>
                )}
                {belowMinimum && usedPreset && (
                  <p className="mt-2 flex gap-2 rounded-lg bg-slate-50 p-2 text-xs text-ink">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    Under the {usedPreset.minKB} KB minimum. A sharper, higher-resolution
                    original will give a larger file.
                  </p>
                )}

                <a
                  href={result.url}
                  download={downloadName}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-base font-bold text-white transition-colors hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  <Download className="h-5 w-5" aria-hidden="true" />
                  Download
                </a>

                <div className="mt-3 flex items-center justify-center gap-5">
                  <button
                    type="button"
                    onClick={startOver}
                    className="flex items-center gap-1.5 text-sm font-semibold text-muted underline-offset-4 transition-colors hover:text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Start Over
                  </button>
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="text-sm font-semibold text-muted underline-offset-4 transition-colors hover:text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    Change size
                  </button>
                </div>
              </div>
            </section>
          )}

          <RequirementsGuide />

          {/* Mobile / tablet ad */}
          <div className="lg:hidden">
            <AdSpace type="bottom" />
          </div>
        </div>

        {/* ── Desktop sidebar ad ──────────────────────────────────────── */}
        <aside
          className="hidden shrink-0 lg:sticky lg:top-20 lg:block"
          suppressHydrationWarning
        >
          <AdSpace type="sidebar" />
        </aside>
      </div>
    </main>
  );
}