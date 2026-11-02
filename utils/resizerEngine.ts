import { centerCrop, makeAspectCrop, PercentCrop, PixelCrop, Crop } from 'react-image-crop';
import { Size, ImageSource, Plan, QualityResult, ProcessedImage } from '@/types/resizer';
import { MIN_DIM_PX, MAX_DIM_PX, CUSTOM_MAX_EDGE, MIN_QUALITY, SEARCH_STEPS, MAX_SHRINKS, MIN_DIMENSION, PICA_OPTIONS } from './resizerConstants';

export const aspectOf = (p: Size): number => p.width / p.height;

export function parseSize(w: string, h: string): Size | null {
  const width = Number(w);
  const height = Number(h);
  const ok = (n: number) => Number.isInteger(n) && n >= MIN_DIM_PX && n <= MAX_DIM_PX;
  return ok(width) && ok(height) ? { width, height } : null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 2 : 1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function pixelsToCm(width: number, height: number): { widthCm: string; heightCm: string } {
  const DPI = 200;
  const CM_PER_INCH = 2.54;
  return {
    widthCm: ((width / DPI) * CM_PER_INCH).toFixed(1),
    heightCm: ((height / DPI) * CM_PER_INCH).toFixed(1)
  };
}

export function getErrorMessage(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

export function get2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create a drawing canvas.');
  return ctx;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This image could not be read. Try a JPG or PNG file.'));
    img.src = url;
  });
}

export function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image encoding failed.'))),
      'image/jpeg',
      quality
    );
  });
}

export function getSourceSize(src: ImageSource): Size {
  return src instanceof HTMLImageElement
    ? { width: src.naturalWidth, height: src.naturalHeight }
    : { width: src.width, height: src.height };
}

export function makeInitialCrop(aspect: number | undefined, width: number, height: number): Crop {
  if (!aspect) return { unit: '%', x: 5, y: 5, width: 90, height: 90 };
  const seed: PercentCrop = width / height > aspect
    ? { unit: '%', x: 0, y: 0, height: 90, width: 0 }
    : { unit: '%', x: 0, y: 0, width: 90, height: 0 };
  return centerCrop(makeAspectCrop(seed, aspect, width, height), width, height);
}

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

export async function getCroppedImg(image: HTMLImageElement, displayed: HTMLImageElement, crop: PixelCrop, size?: Size): Promise<HTMLCanvasElement> {
  const scaleX = image.naturalWidth / displayed.clientWidth;
  const scaleY = image.naturalHeight / displayed.clientHeight;
  const sx = Math.max(0, Math.round(crop.x * scaleX));
  const sy = Math.max(0, Math.round(crop.y * scaleY));
  const sw = Math.max(1, Math.min(image.naturalWidth - sx, Math.round(crop.width * scaleX)));
  const sh = Math.max(1, Math.min(image.naturalHeight - sy, Math.round(crop.height * scaleY)));

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const ctx = get2dContext(cropped);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);

  if (!size) return cropped;
  const exact = document.createElement('canvas');
  exact.width = size.width;
  exact.height = size.height;
  const pica = await createPica();
  await pica.resize(cropped, exact, PICA_OPTIONS);
  return exact;
}

function planOutput(img: ImageSource, exact: boolean): Plan {
  const { width: iw, height: ih } = getSourceSize(img);
  const scale = exact ? 1 : Math.min(1, CUSTOM_MAX_EDGE / Math.max(iw, ih));
  return {
    sx: 0, sy: 0, sw: iw, sh: ih,
    outW: Math.max(1, Math.round(iw * scale)),
    outH: Math.max(1, Math.round(ih * scale)),
  };
}

async function findBestQuality(canvas: HTMLCanvasElement, targetBytes: number): Promise<QualityResult> {
  const maxBlob = await canvasToBlob(canvas, 1);
  if (maxBlob.size <= targetBytes) return { ok: true, blob: maxBlob, quality: 1 };

  const minBlob = await canvasToBlob(canvas, MIN_QUALITY);
  if (minBlob.size > targetBytes) return { ok: false, minSize: minBlob.size };

  let lo = MIN_QUALITY;
  let hi = 1;
  let bestBlob: Blob = minBlob;
  let bestQuality = MIN_QUALITY;

  for (let i = 0; i < SEARCH_STEPS; i++) {
    const mid = (lo + hi) / 2;
    const blob = await canvasToBlob(canvas, mid);
    if (blob.size <= targetBytes) {
      bestBlob = blob;
      bestQuality = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return { ok: true, blob: bestBlob, quality: bestQuality };
}

export async function processImage(img: ImageSource, targetBytes: number, exact: boolean): Promise<ProcessedImage> {
  const pica = await createPica();
  const plan = planOutput(img, exact);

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
      await pica.resize(src, dest, PICA_OPTIONS);
    }

    const found = await findBestQuality(dest, targetBytes);
    if (found.ok) {
      return { blob: found.blob, size: found.blob.size, quality: found.quality, width: w, height: h, reduced };
    }

    if (exact) throw new Error(`Couldn't reach ${Math.round(targetBytes / 1024)} KB at exactly ${w} × ${h} px. Try a higher KB limit or smaller dimensions.`);

    const ratio = Math.sqrt(targetBytes / found.minSize) * 0.97;
    const factor = Math.min(0.9, Math.max(0.5, ratio));
    w = Math.round(w * factor);
    h = Math.round(h * factor);
    reduced = true;

    if (w < MIN_DIMENSION || h < MIN_DIMENSION) break;
  }
  throw new Error(`Couldn't reach ${Math.round(targetBytes / 1024)} KB without making the image unreadable. Try a larger size.`);
}