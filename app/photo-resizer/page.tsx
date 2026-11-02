'use client';

import { useEffect, useRef, useState } from 'react';
import type Pica from 'pica';
import { Upload, Download, ChevronDown, RotateCcw, RefreshCw, Check, Info, X, Bold } from 'lucide-react';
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

type PresetId = 'mpsc-photo' | 'mpsc-signature' | 'upsc-photo' | 'upsc-signature';
type ActivePresetId = PresetId | 'custom'; // 'custom' = manual width / height / KB

interface Size {
  width: number;
  height: number;
}

interface Preset extends Size {
  id: PresetId;
  exam: 'MPSC' | 'UPSC';
  label: string;
  maxKB: number;
  minKB: number; // 0 = no minimum known
}

interface SourceImage {
  file: File;
  url: string;
  width: number;
  height: number;
}

type ImageSource = HTMLImageElement | HTMLCanvasElement;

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

const EXAMS = ['MPSC', 'UPSC'] as const;
const DEFAULT_PRESET_ID: PresetId = 'mpsc-photo';
const MIN_DIM_PX = 20;
const MAX_DIM_PX = 4000;

const PRESETS: Record<PresetId, Preset> = {
  'mpsc-photo': {
    id: 'mpsc-photo', exam: 'MPSC', label: 'MPSC Photo',
    maxKB: 50, minKB: 20, width: 275, height: 354,
  },
  'mpsc-signature': {
    id: 'mpsc-signature', exam: 'MPSC', label: 'MPSC Signature',
    maxKB: 20, minKB: 10, width: 275, height: 118,
  },
  'upsc-photo': {
    id: 'upsc-photo', exam: 'UPSC', label: 'UPSC Photo',
    maxKB: 200, minKB: 0, width: 350, height: 450,
  },
  'upsc-signature': {
    id: 'upsc-signature', exam: 'UPSC', label: 'UPSC Signature',
    maxKB: 100, minKB: 0, width: 500, height: 500,
  },
};

const aspectOf = (p: Size): number => p.width / p.height;

/** Both fields valid → exact size. Otherwise null (= keep the crop's own proportions). */
function parseSize(w: string, h: string): Size | null {
  const width = Number(w);
  const height = Number(h);
  const ok = (n: number) => Number.isInteger(n) && n >= MIN_DIM_PX && n <= MAX_DIM_PX;
  return ok(width) && ok(height) ? { width, height } : null;
}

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
interface PicaInstance {
  resize: (
    from: HTMLImageElement | HTMLCanvasElement,
    to: HTMLCanvasElement,
    options?: { alpha?: boolean; unsharpAmount?: number; unsharpRadius?: number; unsharpThreshold?: number }
  ) => Promise<HTMLCanvasElement>;
  toBlob: (canvas: HTMLCanvasElement, mimeType: string, quality?: number) => Promise<Blob>;
}


async function createPica(): Promise<PicaInstance> {
  // Loaded on demand so pica never touches the server render.
  const mod = await import('pica');
  const PicaCtor = ((mod as unknown as { default?: unknown }).default ?? mod) as {
    new(options?: { features?: string[] }): PicaInstance;
  };

  // Web-worker mode ('ww') is skipped on purpose: it depends on bundler-specific
  // worker packaging, a common source of Next.js build errors.
  return new PicaCtor({ features: ['js', 'wasm'] });
}

/**
 * 1. Cuts the selected region out of the full-resolution image.
 * 2. If `size` is given, uses pica to force the canvas to EXACTLY
 *    size.width × size.height pixels.
 * The returned canvas is what goes into the compression engine.
 */
async function getCroppedImg(
  image: HTMLImageElement, // full-resolution decoded image (imgRef.current)
  displayed: HTMLImageElement, // the <img> rendered inside <ReactCrop>
  crop: PixelCrop,
  size?: Size
): Promise<HTMLCanvasElement> {
  // The crop is in on-screen pixels; scale it up to the image's real pixels.
  const scaleX = image.naturalWidth / displayed.clientWidth;
  const scaleY = image.naturalHeight / displayed.clientHeight;

  const sx = Math.max(0, Math.round(crop.x * scaleX));
  const sy = Math.max(0, Math.round(crop.y * scaleY));
  const sw = Math.max(1, Math.min(image.naturalWidth - sx, Math.round(crop.width * scaleX)));
  const sh = Math.max(1, Math.min(image.naturalHeight - sy, Math.round(crop.height * scaleY)));

  // Temporary canvas holding just the cropped region. Flattened onto white
  // first: pica ignores alpha, so transparent PNG pixels would turn black.
  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const ctx = get2dContext(cropped);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);

  if (!size) return cropped; // custom mode with no dimensions: keep the crop as is

  // Force the exact pixel dimensions with pica (high-quality Lanczos resize).
  const exact = document.createElement('canvas');
  exact.width = size.width;
  exact.height = size.height;
  const pica = await createPica();
  await pica.resize(cropped, exact, PICA_OPTIONS);
  return exact;
}

/**
 * Decide which part of the source to use and what size the output should be.
 *  - photo preset:     crop to the 3.5:4.5 ratio, then scale to exact px
 *  - signature preset: scale down to fit inside the box (never upscale)
 *  - custom:           keep proportions, cap the longest edge
 */
function planOutput(img: ImageSource, exact: boolean): Plan {
  const { width: iw, height: ih } = getSourceSize(img);
  // Exact-size targets were already resized by getCroppedImg: keep them as they are.
  const scale = exact ? 1 : Math.min(1, CUSTOM_MAX_EDGE / Math.max(iw, ih));
  return {
    sx: 0, sy: 0, sw: iw, sh: ih,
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
  targetBytes: number,
  exact: boolean
): Promise<ProcessedImage> {
  const pica = await createPica();
  const plan = planOutput(img, exact);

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

    if (exact) {
      // Shrinking would break the exact pixel requirement, so fail clearly instead.
      throw new Error(
        `Couldn't reach ${Math.round(targetBytes / 1024)} KB at exactly ${w} × ${h} px. Try a higher KB limit or smaller dimensions.`
      );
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

function WorkflowGuide() {
  const steps = [
    {
      step: '01',
      title: 'Upload Image',
      desc: 'Drop your photo or signature (JPG, PNG, WebP).',
    },
    {
      step: '02',
      title: 'Select Exam & Crop',
      desc: 'Choose your preset (MPSC/UPSC) and adjust the box.',
    },
    {
      step: '03',
      title: 'Compress & Download',
      desc: 'Get exact KB and cm dimensions instantly.',
    },
  ];

  return (
    <section aria-labelledby="workflow-heading" className="rounded-2xl border border-slate-200 bg-card p-4">
      <h2 id="workflow-heading" className="text-xs font-bold uppercase tracking-wider text-muted">
        How it works
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.step} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-xs font-extrabold text-brand">
              {s.step}
            </span>
            <div>
              <p className="text-sm font-bold text-ink">{s.title}</p>
              <p className="mt-0.5 text-xs text-muted">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
 * Page
 * ──────────────────────────────────────────────────────────────────────────── */
function NumberField(props: {
  id: string;
  label: string;
  value: string;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onEnter: () => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="block text-xs font-semibold text-ink">
        {props.label}
      </label>
      <input
        id={props.id}
        type="number"
        inputMode="numeric"
        min={props.min}
        max={props.max}
        step={1}
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') props.onEnter();
        }}
        className="mt-1 w-full rounded-lg border border-slate-200 bg-card px-2.5 py-1.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60"
      />
    </div>
  );
}

export default function PhotoResizerPage() {
  const [source, setSource] = useState<SourceImage | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [presetId, setPresetId] = useState<ActivePresetId>(DEFAULT_PRESET_ID);
  const [targetKB, setTargetKB] = useState<string>(String(PRESETS[DEFAULT_PRESET_ID].maxKB));
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(aspectOf(PRESETS[DEFAULT_PRESET_ID]));
  const [customW, setCustomW] = useState<string>('');
  const [customH, setCustomH] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const inputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null); // decoded image for the current file

  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const cropImgRef = useRef<HTMLImageElement>(null); // the <img> shown inside <ReactCrop>

  const preset: Preset | null = presetId === 'custom' ? null : PRESETS[presetId];
  const view: 'drop' | 'config' | 'done' = result ? 'done' : source ? 'config' : 'drop';

  const presetSize = preset ? pixelsToCm(preset.width, preset.height) : null;
  const customSize = parseSize(customW, customH);
  const customSizeCm = customSize ? pixelsToCm(customSize.width, customSize.height) : null;

  const targetSummary = preset
    ? `Target: ${preset.width} × ${preset.height} px (~${presetSize?.widthCm} × ${presetSize?.heightCm} cm), under ${preset.maxKB} KB`
    : `Target: ${customSize ? `${customSize.width} × ${customSize.height} px (~${customSizeCm?.widthCm} × ${customSizeCm?.heightCm} cm)` : "your crop's proportions"}, under ${targetKB || '…'} KB`;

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

  function selectTarget(id: ActivePresetId): void {
    setPresetId(id);
    setError('');

    if (id === 'custom') {
      const size = parseSize(customW, customH);
      setAspectRatio(size ? aspectOf(size) : undefined);
      if (size) resetCrop(aspectOf(size));
      return;
    }

    const p = PRESETS[id];
    setTargetKB(String(p.maxKB));
    setAspectRatio(aspectOf(p));
    resetCrop(aspectOf(p));
  }

  function onTargetChange(value: string): void {
    setTargetKB(value);
    setError('');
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

  // Typing both width and height locks the crop box to that ratio, so the
  // exact-pixel resize never stretches the image.
  function onCustomDimChange(field: 'w' | 'h', value: string): void {
    const nextW = field === 'w' ? value : customW;
    const nextH = field === 'h' ? value : customH;
    if (field === 'w') setCustomW(value);
    else setCustomH(value);

    const size = parseSize(nextW, nextH);
    setAspectRatio(size ? aspectOf(size) : undefined);
    if (size) resetCrop(aspectOf(size));
    setError('');
  }

  /** Converts pixel dimensions to centimeter equivalents (based on standard 96 DPI screen resolution: 1 inch = 2.54 cm = 96 px). */
  function pixelsToCm(width: number, height: number): { widthCm: string; heightCm: string } {
    const DPI = 200;
    const CM_PER_INCH = 2.54;
    const widthCm = ((width / DPI) * CM_PER_INCH).toFixed(1);
    const heightCm = ((height / DPI) * CM_PER_INCH).toFixed(1);
    return { widthCm, heightCm };
  }

  async function handleCompress(): Promise<void> {
    const img = imgRef.current;
    const displayed = cropImgRef.current;
    if (isProcessing || !img || !source) return;
    if (!displayed || displayed.clientWidth === 0) {
      setError('The image is still loading. Try again in a moment.');
      return;
    }
    setError('');

    // 1. Resolve the target: a preset (exact px + KB) or the custom fields.
    let size: Size | null = null;
    let kb: number;
    if (preset) {
      size = { width: preset.width, height: preset.height };
      kb = preset.maxKB;
    } else {
      kb = Number(targetKB);
      size = parseSize(customW, customH);
      if ((customW !== '' || customH !== '') && !size) {
        setError(`Enter both width and height (${MIN_DIM_PX}–${MAX_DIM_PX} px), or leave both empty.`);
        return;
      }
    }
    if (!Number.isFinite(kb) || kb < MIN_TARGET_KB || kb > MAX_TARGET_KB) {
      setError(`Enter a size between ${MIN_TARGET_KB} and ${MAX_TARGET_KB} KB.`);
      return;
    }

    setIsProcessing(true);
    try {
      // 2. Crop, then force the exact pixel size with pica.
      const pixelCrop: PixelCrop =
        completedCrop && completedCrop.width >= 1 && completedCrop.height >= 1
          ? completedCrop
          : { unit: 'px', x: 0, y: 0, width: displayed.clientWidth, height: displayed.clientHeight };
      const input = await getCroppedImg(img, displayed, pixelCrop, size ?? undefined);

      // 3. Existing binary-search compression (floored so it never goes over).
      const out = await processImage(input, Math.floor(kb * 1024), size !== null);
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
    setPresetId(DEFAULT_PRESET_ID);
    setTargetKB(String(PRESETS[DEFAULT_PRESET_ID].maxKB));
    setAspectRatio(aspectOf(PRESETS[DEFAULT_PRESET_ID]));
    setCustomW('');
    setCustomH('');
    setCrop(undefined);
    setCompletedCrop(null);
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
  const finalSizeCm = result ? pixelsToCm(result.width, result.height) : { widthCm: '0', heightCm: '0' };

  /* ── Render ───────────────────────────────────────────────────────────── */

  return (
    <main
      className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8"
      suppressHydrationWarning
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        {/* ── Main column ─────────────────────────────────────────────── */}
        <div className="min-w-0 flex-1 space-y-3">
          {/* Ultra-compact header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-slate-200 pb-2">
            <div suppressHydrationWarning>
              <h1 className="text-xl font-extrabold tracking-tight text-ink">
                Photo &amp; Signature Resizer
              </h1>
              <p className="text-xs text-muted">
                Exact KB &amp; pixel sizing for MPSC &amp; UPSC. 100% private &amp; client-side.
              </p>
            </div>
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
                className={`flex h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand md:h-52 ${isDragging
                  ? 'border-brand bg-orange-50'
                  : 'border-slate-300 bg-card hover:border-brand'
                  }`}
              >
                <Upload className="h-8 w-8 text-brand" strokeWidth={1.5} aria-hidden="true" />
                <p className="mt-2 text-lg font-bold text-ink">
                  Drop your photo or signature here
                </p>
                <span className="mt-2 inline-block rounded-xl bg-brand px-6 py-2 text-sm font-bold text-white">
                  Select Image
                </span>
                <p className="mt-2 text-xs text-muted">JPG, PNG or WebP, up to 25 MB</p>
              </div>

              {error && (
                <p role="alert" className="mt-2 text-center text-sm font-medium text-red-600">
                  {error}
                </p>
              )}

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

                <label htmlFor="target-exam" className="mt-3 text-sm font-semibold text-ink">
                  Select Target Exam
                </label>
                <div className="relative mt-1.5 w-full overflow-hidden">
                  <select
                    id="target-exam"
                    value={presetId}
                    disabled={isProcessing}
                    onChange={(e) => selectTarget(e.target.value as ActivePresetId)}
                    className="w-full appearance-none truncate rounded-xl border border-slate-200 bg-card py-2 pl-3 pr-10 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60"
                  >
                    {EXAMS.map((exam) => (
                      <optgroup key={exam} label={exam}>
                        {Object.values(PRESETS)
                          .filter((p) => p.exam === exam)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label} ({p.width}×{p.height}px, &lt;{p.maxKB}KB)
                            </option>
                          ))}
                      </optgroup>
                    ))}
                    <option value="custom">Custom size…</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted">{targetSummary}</p>
                <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-orange-50/60 px-3 py-2 text-xs text-ink">
                  <Info className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <span>
                    {preset ? (
                      <>
                        Meets official standard of approximately{' '}
                        <strong>
                          {presetSize?.widthCm} × {presetSize?.heightCm} cm
                        </strong>{' '}
                        at standard print resolution.
                      </>
                    ) : (
                      <>
                        Custom dimensions optimized for web portal upload limits.
                      </>
                    )}
                  </span>
                </div>

                {presetId === 'custom' && (
                  <>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <NumberField
                        id="custom-w" label="Width (px)" value={customW}
                        min={MIN_DIM_PX} max={MAX_DIM_PX} disabled={isProcessing}
                        onChange={(v) => onCustomDimChange('w', v)}
                        onEnter={() => void handleCompress()}
                      />
                      <NumberField
                        id="custom-h" label="Height (px)" value={customH}
                        min={MIN_DIM_PX} max={MAX_DIM_PX} disabled={isProcessing}
                        onChange={(v) => onCustomDimChange('h', v)}
                        onEnter={() => void handleCompress()}
                      />
                      <NumberField
                        id="custom-kb" label="Max KB" value={targetKB}
                        min={MIN_TARGET_KB} max={MAX_TARGET_KB} disabled={isProcessing}
                        onChange={onTargetChange}
                        onEnter={() => void handleCompress()}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      Leave width and height empty to keep your crop&apos;s proportions.
                    </p>
                  </>
                )}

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
                  Final image: {result.width} × {result.height} px (~{finalSizeCm.widthCm} × {finalSizeCm.heightCm} cm), JPEG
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

          {/* Place this directly below your Resizer tool container */}
          <section className="mt-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-extrabold text-foreground mb-4">
                Official MPSC Photo & Signature Specifications
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Uploading the correct photograph and signature is a critical step in the MPSC application process.
                Incorrect dimensions or file sizes are the leading causes of form rejection. Our auto-resizer
                strictly adheres to the guidelines mandated by the official portal.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 mb-10">
              {/* Photo Guidelines Card */}
              <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
                <div className="flex items-center mb-6">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mr-4">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                  </div>
                  <h3 className="text-xl font-bold text-foreground">1. Passport Photograph</h3>
                </div>
                <ul className="space-y-4 text-muted-foreground text-sm">
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Format:</strong> <span>Strictly .jpg or .jpeg format.</span></li>
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Size:</strong> <span className="font-semibold text-primary">20 KB to 50 KB.</span></li>
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Dimensions:</strong> <span>Width 3.5 cm × Height 4.5 cm (Aspect Ratio ~3:4).</span></li>
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Visual Quality:</strong> <span>Recent color photo with a light background (preferably white). Face must cover 70-80% of the area without hats or dark glasses.</span></li>
                </ul>
              </div>

              {/* Signature Guidelines Card */}
              <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
                <div className="flex items-center mb-6">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center mr-4">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                  </div>
                  <h3 className="text-xl font-bold text-foreground">2. Signature Guidelines</h3>
                </div>
                <ul className="space-y-4 text-muted-foreground text-sm">
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Format:</strong> <span>Strictly .jpg or .jpeg format.</span></li>
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">File Size:</strong> <span className="font-semibold text-primary">10 KB to 20 KB.</span></li>
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Dimensions:</strong> <span>Width 3.5 cm × Height 1.5 cm.</span></li>
                  <li className="flex items-start"><strong className="text-foreground w-28 shrink-0">Execution:</strong> <span>Must be signed on white paper with a black or dark blue ink pen. Block letters are not permitted.</span></li>
                </ul>
              </div>
            </div>

            {/* Rejection Warning Banner */}
            <div className="bg-destructive/10 border-l-4 border-destructive p-6 rounded-r-2xl">
              <h3 className="text-lg font-bold text-destructive-foreground mb-2">Common Rejection Reasons</h3>
              <p className="text-sm text-destructive-foreground/90">
                Applications are frequently rejected if the uploaded photograph is blurred, too dark, or taken via a mobile selfie camera with a skewed angle. Ensure you crop out messy backgrounds and maintain high DPI (Dots Per Inch) clarity before compressing the image size.
              </p>
            </div>
          </section>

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