// app/photo-resizer/page.tsx
'use client';

import { useEffect, useRef, useState, SyntheticEvent } from 'react';
import ReactCrop, { Crop as ReactCropType, PixelCrop, convertToPixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Upload,
  Download,
  ChevronDown,
  RotateCcw,
  RefreshCw,
  Check,
  Info,
  X,
  Crop as CropIcon,
  ShieldCheck,
} from 'lucide-react';
import { AdSpace } from '@/components/AdSpace';

import { SourceImage, ResultState, ActivePresetId, Size } from '@/types/resizer';
import {
  ACCEPTED_TYPES,
  MAX_INPUT_BYTES,
  DEFAULT_PRESET_ID,
  PRESETS,
  EXAMS,
  MIN_DIM_PX,
  MAX_DIM_PX,
  MIN_TARGET_KB,
  MAX_TARGET_KB,
} from '@/utils/resizerConstants';
import {
  getErrorMessage,
  loadImage,
  aspectOf,
  parseSize,
  pixelsToCm,
  getCroppedImg,
  processImage,
  formatBytes,
  makeInitialCrop,
} from '@/utils/resizerEngine';
import { RequirementsGuide, OfficialSpecsInfo } from '@/components/ResizerGuides';
import NumberField from '@/components/NumberField';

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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const cropImgRef = useRef<HTMLImageElement>(null);

  const [crop, setCrop] = useState<ReactCropType>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);

  const preset = presetId === 'custom' ? null : PRESETS[presetId];
  const view = result ? 'done' : source ? 'config' : 'drop';

  const presetSize = preset ? pixelsToCm(preset.width, preset.height) : null;
  const customSize = parseSize(customW, customH);
  const customSizeCm = customSize ? pixelsToCm(customSize.width, customSize.height) : null;
  const targetSummary = preset
    ? `Target: ${preset.width} × ${preset.height} px (~${presetSize?.widthCm} × ${presetSize?.heightCm} cm), under ${preset.maxKB} KB`
    : `Target: ${
        customSize
          ? `${customSize.width} × ${customSize.height} px (~${customSizeCm?.widthCm} × ${customSizeCm?.heightCm} cm)`
          : "your crop's proportions"
      }, under ${targetKB || '…'} KB`;

  useEffect(() => {
    const sUrl = source?.url;
    const rUrl = result?.url;
    return () => {
      if (sUrl) URL.revokeObjectURL(sUrl);
      if (rUrl) URL.revokeObjectURL(rUrl);
    };
  }, [source?.url, result?.url]);

  async function handleFile(file: File | null | undefined) {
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

  function selectTarget(id: ActivePresetId) {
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

  function resetCrop(aspect: number | undefined, el: HTMLImageElement | null = cropImgRef.current) {
    if (!el) return;
    const next = makeInitialCrop(aspect, el.clientWidth, el.clientHeight);
    setCrop(next);
    setCompletedCrop(convertToPixelCrop(next, el.clientWidth, el.clientHeight));
  }

  function onImageLoad(e: SyntheticEvent<HTMLImageElement>) {
    const el = e.currentTarget;
    if (crop) setCompletedCrop(convertToPixelCrop(crop, el.clientWidth, el.clientHeight));
    else resetCrop(aspectRatio, el);
  }

  function onCustomDimChange(field: 'w' | 'h', value: string) {
    const nextW = field === 'w' ? value : customW;
    const nextH = field === 'h' ? value : customH;
    if (field === 'w') setCustomW(value);
    else setCustomH(value);
    const size = parseSize(nextW, nextH);
    setAspectRatio(size ? aspectOf(size) : undefined);
    if (size) resetCrop(aspectOf(size));
    setError('');
  }

  async function handleCompress() {
    const img = imgRef.current;
    const displayed = cropImgRef.current;
    if (isProcessing || !img || !source) return;
    if (!displayed || displayed.clientWidth === 0) {
      setError('The image is still loading. Try again in a moment.');
      return;
    }
    setError('');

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
      const pixelCrop: PixelCrop =
        completedCrop && completedCrop.width >= 1 && completedCrop.height >= 1
          ? completedCrop
          : { unit: 'px', x: 0, y: 0, width: displayed.clientWidth, height: displayed.clientHeight };
      const input = await getCroppedImg(img, displayed, pixelCrop, size ?? undefined);
      const out = await processImage(input, Math.floor(kb * 1024), size !== null);
      setResult({ ...out, url: URL.createObjectURL(out.blob), presetId, targetKB: kb });
    } catch (e) {
      setError(getErrorMessage(e, 'Something went wrong while processing the image.'));
    } finally {
      setIsProcessing(false);
    }
  }

  function startOver() {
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
    if (inputRef.current) inputRef.current.value = '';
  }

  const usedPreset = result && result.presetId !== 'custom' ? PRESETS[result.presetId] : null;
  const belowMinimum = Boolean(result && usedPreset && result.size < usedPreset.minKB * 1024);
  const changePct = result && source ? Math.round((1 - result.size / source.file.size) * 100) : 0;
  const downloadName = source
    ? `${source.file.name.replace(/\.[^.]+$/, '') || 'image'}-${result?.targetKB ?? ''}KB.jpg`
    : 'image.jpg';
  const finalSizeCm = result ? pixelsToCm(result.width, result.height) : { widthCm: '0', heightCm: '0' };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8" suppressHydrationWarning>
      {/* Standardized Enterprise Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-brand shadow-2xs mt-0.5">
            <CropIcon className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Photo &amp; Signature Resizer (फोटो व स्वाक्षरी रिसायझर)
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-3xl leading-relaxed">
              Crop and compress passport photos (20–50 KB) and signatures (10–20 KB) to exact mpsconline.gov.in and UPSC portal pixel specifications.
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-card px-4 py-2.5 shadow-2xs shrink-0">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted">
              100% Private
            </span>
            <span className="text-xs font-extrabold text-ink">
              Processed Locally in Browser
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-6">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />

          {view === 'drop' && (
            <section aria-label="Upload Photo or Signature">
              <div
                role="button"
                tabIndex={0}
                aria-label="Select an image or drop it here"
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFile(e.dataTransfer.files[0]);
                }}
                className={`flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 sm:p-6 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  isDragging
                    ? 'border-brand bg-brand/5'
                    : 'border-slate-300 bg-card hover:border-slate-400 shadow-xs'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand mb-3">
                  <Upload className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="text-base sm:text-lg font-extrabold text-ink">
                  Drop your photo or signature here (फोटो किंवा स्वाक्षरी निवडा)
                </p>
                <p className="mt-1 text-xs sm:text-sm font-medium text-muted">
                  Supports JPG, PNG or WebP up to 25 MB • Instant 20–50 KB Output
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-2.5 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-brand/90">
                  Select Image from Device
                </span>
              </div>
              {error && (
                <p role="alert" className="mt-3 text-center text-sm font-bold text-red-600">
                  {error}
                </p>
              )}
            </section>
          )}

          {view === 'config' && source && (
            <section className="grid gap-6 md:grid-cols-[3fr_2fr]">
              <div className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
                <div className="flex justify-center rounded-xl border border-slate-200 bg-surface p-3 overflow-hidden">
                  <ReactCrop
                    crop={crop}
                    onChange={(_, pCrop) => setCrop(pCrop)}
                    onComplete={(pCrop) => setCompletedCrop(pCrop)}
                    aspect={aspectRatio}
                    minWidth={20}
                    minHeight={20}
                    keepSelection
                    disabled={isProcessing}
                    className="max-h-56 md:max-h-72"
                  >
                    <img
                      ref={cropImgRef}
                      src={source.url}
                      alt="Crop preview"
                      onLoad={onImageLoad}
                      className="max-h-56 w-auto object-contain md:max-h-72"
                    />
                  </ReactCrop>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{source.file.name}</p>
                    <p className="text-xs font-medium text-muted">
                      Original: {source.width} × {source.height} px · {formatBytes(source.file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startOver}
                    disabled={isProcessing}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-slate-100 focus:outline-none disabled:opacity-50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
                <div>
                  <h2 className="text-base font-extrabold text-ink">
                    Compression Settings (मापे निवडा)
                  </h2>
                  <label htmlFor="target-exam" className="mt-4 block text-xs font-extrabold uppercase tracking-wider text-muted">
                    Select Target Exam &amp; Document Type
                  </label>
                  <div className="relative mt-1.5 w-full">
                    <select
                      id="target-exam"
                      value={presetId}
                      disabled={isProcessing}
                      onChange={(e) => selectTarget(e.target.value as ActivePresetId)}
                      className="w-full appearance-none truncate rounded-xl border border-slate-300 bg-surface py-2.5 pl-3.5 pr-10 text-xs sm:text-sm font-bold text-ink focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60"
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
                      <option value="custom">Custom Dimensions &amp; KB…</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-muted">{targetSummary}</p>

                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs text-ink">
                    <Info className="h-4 w-4 shrink-0 text-brand mt-0.5" aria-hidden="true" />
                    <span>
                      {preset ? (
                        <>
                          Matches official MPSC/UPSC standard of{' '}
                          <strong>
                            {presetSize?.widthCm} × {presetSize?.heightCm} cm
                          </strong>
                          .
                        </>
                      ) : (
                        <>Custom dimensions tailored for portal upload limits.</>
                      )}
                    </span>
                  </div>

                  {presetId === 'custom' && (
                    <div className="mt-4">
                      <div className="grid grid-cols-3 gap-2.5">
                        <NumberField
                          id="custom-w"
                          label="Width (px)"
                          value={customW}
                          min={MIN_DIM_PX}
                          max={MAX_DIM_PX}
                          disabled={isProcessing}
                          onChange={(v) => onCustomDimChange('w', v)}
                          onEnter={() => void handleCompress()}
                        />
                        <NumberField
                          id="custom-h"
                          label="Height (px)"
                          value={customH}
                          min={MIN_DIM_PX}
                          max={MAX_DIM_PX}
                          disabled={isProcessing}
                          onChange={(v) => onCustomDimChange('h', v)}
                          onEnter={() => void handleCompress()}
                        />
                        <NumberField
                          id="custom-kb"
                          label="Max KB"
                          value={targetKB}
                          min={MIN_TARGET_KB}
                          max={MAX_TARGET_KB}
                          disabled={isProcessing}
                          onChange={(v) => {
                            setTargetKB(v);
                            setError('');
                          }}
                          onEnter={() => void handleCompress()}
                        />
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-muted">
                        Leave width and height empty to preserve your crop proportions.
                      </p>
                    </div>
                  )}

                  {error && (
                    <p role="alert" className="mt-3 text-xs font-bold text-red-600">
                      {error}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCompress()}
                  disabled={isProcessing}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-brand/90 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Compressing to {targetKB} KB…
                    </>
                  ) : (
                    'Compress & Resize Image'
                  )}
                </button>
              </div>
            </section>
          )}

          {view === 'done' && result && source && (
            <section className="grid gap-6 md:grid-cols-[3fr_2fr]">
              <div className="rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
                <div className="rounded-xl border border-slate-200 bg-surface p-3">
                  <img
                    src={result.url}
                    alt="Resized image preview"
                    className="mx-auto h-52 w-auto max-w-full object-contain md:h-64"
                  />
                </div>
                <p className="mt-3 text-xs font-bold text-muted">
                  Final Output: {result.width} × {result.height} px (~{finalSizeCm.widthCm} ×{' '}
                  {finalSizeCm.heightCm} cm) · Standard JPEG
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100">
                      <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-extrabold text-ink">
                      Portal-Ready Image Generated
                    </h2>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-xl border border-slate-200 bg-surface p-3">
                      <p className="text-xs font-bold text-muted">Original Size</p>
                      <p className="mt-0.5 text-lg font-black text-ink">
                        {formatBytes(source.file.size)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                      <p className="text-xs font-bold text-emerald-900">Final Size</p>
                      <p className="mt-0.5 text-lg font-black text-emerald-700">
                        {formatBytes(result.size)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-center text-xs font-semibold text-muted">
                    {changePct >= 0 ? `${changePct}% smaller` : `${Math.abs(changePct)}% larger`} ·
                    Max limit {result.targetKB} KB · Quality {Math.round(result.quality * 100)}%
                  </p>

                  {result.reduced && (
                    <p className="mt-3 flex gap-2 rounded-xl border border-slate-200 bg-surface p-2.5 text-xs font-medium text-ink">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      Scaled to {result.width} × {result.height} px to guarantee compliance under{' '}
                      {result.targetKB} KB.
                    </p>
                  )}

                  {belowMinimum && usedPreset && (
                    <p className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-950">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                      Below the {usedPreset.minKB} KB minimum. Upload a higher-resolution source photo.
                    </p>
                  )}
                </div>

                <div className="mt-5">
                  <a
                    href={result.url}
                    download={downloadName}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-brand/90 focus:outline-none"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Ready File ({formatBytes(result.size)})
                  </a>

                  <div className="mt-3.5 flex items-center justify-center gap-6">
                    <button
                      type="button"
                      onClick={startOver}
                      className="flex items-center gap-1.5 text-xs font-extrabold text-muted transition-colors hover:text-ink cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Upload Another
                    </button>
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="text-xs font-extrabold text-muted transition-colors hover:text-ink cursor-pointer"
                    >
                      Adjust Crop / KB
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          <RequirementsGuide />
          <OfficialSpecsInfo />

          <div className="lg:hidden">
            <AdSpace type="bottom" />
          </div>
        </div>

        <aside className="hidden shrink-0 lg:sticky lg:top-24 lg:block" suppressHydrationWarning>
          <AdSpace type="sidebar" />
        </aside>
      </div>
    </main>
  );
}