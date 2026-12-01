// components/PhotoResizerClient.tsx
'use client';

import React, { useEffect, useRef, useState, SyntheticEvent } from 'react';
import ReactCrop, { Crop as ReactCropType, PixelCrop, convertToPixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Upload,
  Download,
  ChevronDown,
  RotateCcw,
  Loader2,
  Check,
  Info,
  X,
  Compass,
  ChevronRight,
  Sliders,
} from 'lucide-react';
import AdSpace from '@/components/AdSpace';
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
import ToolLinkMesh from './ToolLinkMesh';

export default function PhotoResizerClient() {
  const [source, setSource] = useState<SourceImage | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [presetId, setPresetId] = useState<ActivePresetId>(DEFAULT_PRESET_ID);
  const [targetKB, setTargetKB] = useState<string>(String(PRESETS[DEFAULT_PRESET_ID].maxKB));
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(
    aspectOf(PRESETS[DEFAULT_PRESET_ID])
  );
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
    ? `लक्ष्य मापे (Target): ${preset.width} × ${preset.height} px (~${presetSize?.widthCm} × ${presetSize?.heightCm} cm), ${preset.maxKB} KB च्या आत`
    : `लक्ष्य मापे (Target): ${
        customSize
          ? `${customSize.width} × ${customSize.height} px (~${customSizeCm?.widthCm} × ${customSizeCm?.heightCm} cm)`
          : 'तुमच्या क्रॉपच्या प्रमाणात'
      }, ${targetKB || '…'} KB च्या आत`;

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
      setError('कृपया फक्त JPG, PNG किंवा WebP फॉरमॅटमधील फोटो निवडा.');
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError('फाईल खूप मोठी आहे (25 MB पेक्षा जास्त). कृपया लहान फोटो निवडा.');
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
      setError(getErrorMessage(e, 'हा फोटो वाचता आला नाही. कृपया दुसरा फोटो निवडा.'));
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
      setError('फोटो अजून लोड होत आहे. कृपया एक सेकंद थांबा.');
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
        setError(
          `Width आणि Height दोन्ही भरा (${MIN_DIM_PX}–${MAX_DIM_PX} px), किंवा दोन्ही रिकामे ठेवा.`
        );
        return;
      }
    }
    if (!Number.isFinite(kb) || kb < MIN_TARGET_KB || kb > MAX_TARGET_KB) {
      setError(`कृपया ${MIN_TARGET_KB} ते ${MAX_TARGET_KB} KB च्या दरम्यान साईझ टाका.`);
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
      setError(getErrorMessage(e, 'फोटो प्रोसेस करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.'));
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
    ? `${source.file.name.replace(/\.[^.]+$/, '') || 'mpsc-image'}-${result?.targetKB ?? ''}KB.jpg`
    : 'mpsc-image.jpg';
  const finalSizeCm = result
    ? pixelsToCm(result.width, result.height)
    : { widthCm: '0', heightCm: '0' };

  return (
    <div className="space-y-8">
      {/* ── 0. FIRST-GLANCE ORIENTATION STRIP ── */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3.5 text-white shadow-xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand text-white mt-0.5 sm:mt-0">
            <Compass className="h-4 w-4" />
          </span>
          <p className="text-xs sm:text-sm font-medium text-slate-200 leading-relaxed">
            <strong className="font-extrabold text-white">MPSC व UPSC फोटो रिसायझर:</strong> तुमचा फोटो किंवा सही निवडा—आयोगाच्या नियमानुसार अचूक KB आणि सेंटीमीटरमध्ये (3.5×4.5 cm) १ क्लिकवर तयार करा.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-300 shrink-0">
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 border border-slate-700">
            1. फोटो/सही निवडा
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
          <span className="rounded-lg bg-slate-800 px-2.5 py-1 border border-slate-700">
            2. MPSC फोटो / सही सेटिंग
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
          <span className="rounded-lg bg-brand/20 text-brand px-2.5 py-1 border border-brand/30 font-extrabold">
            3. डाउनलोड करा
          </span>
        </div>
      </div>

      {/* ── 1. MAIN WORKSPACE + SIDEBAR ── */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-6">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />

          {/* STEP 1: DROPZONE */}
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
                className={`flex min-h-[250px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 sm:p-6 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  isDragging
                    ? 'border-brand bg-brand/5'
                    : 'border-slate-300 bg-card hover:border-slate-400 shadow-xs'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand mb-3.5 shadow-2xs">
                  <Upload className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
                </div>
                <p className="text-base sm:text-lg font-extrabold text-ink">
                  फोटो किंवा स्वाक्षरी येथे टाका (Drop Photo or Signature Here)
                </p>
                <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-md">
                  JPG, PNG किंवा WebP (25 MB पर्यंत) • तुमचा फोटो कोणत्याही सर्व्हरवर सेव्ह केला जात नाही
                </p>
                <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-brand/90">
                  <Upload className="h-4 w-4" />
                  गॅलरीतून फोटो निवडा (Select Image)
                </span>
              </div>
              {error && (
                <p role="alert" className="mt-3 text-center text-sm font-bold text-red-600">
                  {error}
                </p>
              )}
            </section>
          )}

          {/* STEP 2: CROP & CONFIGURE (320px Safe) */}
          {view === 'config' && source && (
            <section className="grid grid-cols-1 gap-6 md:grid-cols-12">
              {/* Left 7 Cols: Mobile-Bounded Cropper */}
              <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                      1. फोटो क्रॉप करा (Adjust Crop Frame)
                    </span>
                    <span className="rounded-md bg-surface border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-muted">
                      {source.width} × {source.height} px
                    </span>
                  </div>

                  <div className="flex justify-center items-center rounded-xl border border-slate-200 bg-surface p-2 sm:p-3 overflow-hidden max-w-full">
                    <ReactCrop
                      crop={crop}
                      onChange={(_, pCrop) => setCrop(pCrop)}
                      onComplete={(pCrop) => setCompletedCrop(pCrop)}
                      aspect={aspectRatio}
                      minWidth={20}
                      minHeight={20}
                      keepSelection
                      disabled={isProcessing}
                      className="max-h-60 sm:max-h-72 max-w-full"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- client-side blob URL + react-image-crop DOM ref */}
                      <img
                        ref={cropImgRef}
                        src={source.url}
                        alt="Crop preview"
                        onLoad={onImageLoad}
                        className="max-h-60 sm:max-h-72 w-auto max-w-full object-contain"
                      />
                    </ReactCrop>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200 pt-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-extrabold text-ink">
                      {source.file.name}
                    </p>
                    <p className="text-xs font-semibold text-muted">
                      मूळ साईझ (Original): {formatBytes(source.file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startOver}
                    disabled={isProcessing}
                    className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-surface px-3 py-1.5 text-xs font-extrabold text-ink transition-colors hover:bg-slate-100 focus:outline-none disabled:opacity-50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" /> बदला (Remove)
                  </button>
                </div>
              </div>

              {/* Right 5 Cols: Compression Settings */}
              <div className="md:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs min-w-0">
                <div>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
                    <Sliders className="h-4 w-4 text-ink shrink-0" />
                    <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-ink">
                      2. परीक्षा व मापे (Settings)
                    </h2>
                  </div>

                  <label
                    htmlFor="target-exam"
                    className="block text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5"
                  >
                    दस्तऐवज प्रकार निवडा (Select Preset)
                  </label>
                  <div className="relative w-full">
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
                  <p className="mt-2 text-xs font-bold text-muted">{targetSummary}</p>

                  <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-xs text-ink">
                    <Info className="h-4 w-4 shrink-0 text-brand mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">
                      {preset ? (
                        <>
                          आयोगाच्या अधिकृत{' '}
                          <strong>
                            {presetSize?.widthCm} × {presetSize?.heightCm} cm
                          </strong>{' '}
                          आणि <strong>{preset.minKB}–{preset.maxKB} KB</strong> निकषांनुसार अचूक सेट केले आहे.
                        </>
                      ) : (
                        <>तुमच्या आवश्यकतेनुसार पिक्सेल आणि कमाल KB मर्यादा खाली सेट करा.</>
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
                        फक्त KB कमी करण्यासाठी Width आणि Height रकाने रिकामे ठेवा.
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
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>{targetKB} KB मध्ये कॉम्प्रेस होत आहे…</span>
                    </>
                  ) : (
                    <span>फोटो रिसाईझ करा (Compress &amp; Resize)</span>
                  )}
                </button>
              </div>
            </section>
          )}

          {/* STEP 3: RESULT & DOWNLOAD */}
          {view === 'done' && result && source && (
            <section className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs min-w-0 flex flex-col justify-between">
                <div className="rounded-xl border border-slate-200 bg-surface p-3 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- client-side blob URL preview */}
                  <img
                    src={result.url}
                    alt="Resized image preview"
                    className="mx-auto h-52 w-auto max-w-full object-contain md:h-64"
                  />
                </div>
                <p className="mt-3 text-xs font-bold text-muted text-center sm:text-left">
                  अंतिम मापे (Output): {result.width} × {result.height} px (~{finalSizeCm.widthCm}{' '}
                  × {finalSizeCm.heightCm} cm) · अधिकृत .JPG फॉरमॅट
                </p>
              </div>

              <div className="md:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs min-w-0">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                      <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-extrabold text-ink">
                      तुमचा फोटो अपलोडसाठी तयार आहे!
                    </h2>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-xl border border-slate-200 bg-surface p-3">
                      <p className="text-xs font-bold text-muted">आधीची साईझ</p>
                      <p className="mt-0.5 text-lg font-black text-ink">
                        {formatBytes(source.file.size)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                      <p className="text-xs font-bold text-emerald-950">नवीन साईझ</p>
                      <p className="mt-0.5 text-lg font-black text-emerald-700">
                        {formatBytes(result.size)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-center text-xs font-bold text-muted">
                    {changePct >= 0 ? `${changePct}% लहान` : `${Math.abs(changePct)}% मोठा`} · कमाल मर्यादा{' '}
                    {result.targetKB} KB · क्लॅरिटी {Math.round(result.quality * 100)}%
                  </p>

                  {result.reduced && (
                    <p className="mt-3 flex gap-2 rounded-xl border border-slate-200 bg-surface p-2.5 text-xs font-medium text-ink">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                      {result.targetKB} KB च्या आत बसवण्यासाठी पिक्सेल {result.width} × {result.height}{' '}
                      px केले आहेत.
                    </p>
                  )}

                  {belowMinimum && usedPreset && (
                    <p className="mt-3 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs font-bold text-amber-950">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                      फोटो {usedPreset.minKB} KB किमान मर्यादेपेक्षा लहान झाला आहे. कृपया थोडा स्पष्ट मूळ फोटो वापरा.
                    </p>
                  )}
                </div>

                <div className="mt-5">
                  <a
                    href={result.url}
                    download={downloadName}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-brand/90 focus:outline-none"
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    फोटो डाउनलोड करा ({formatBytes(result.size)})
                  </a>

                  <div className="mt-4 flex items-center justify-center gap-6">
                    <button
                      type="button"
                      onClick={startOver}
                      className="flex items-center gap-1.5 text-xs font-extrabold text-muted transition-colors hover:text-ink cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> नवीन फोटो निवडा
                    </button>
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="text-xs font-extrabold text-muted transition-colors hover:text-ink cursor-pointer"
                    >
                      क्रॉप / KB बदला
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          <RequirementsGuide />
          <OfficialSpecsInfo />
          <ToolLinkMesh currentPath="/photo-resizer" />

          {/* <div className="lg:hidden">
            <AdSpace type="bottom" />
          </div> */}
        </div>

        {/* <aside className="hidden shrink-0 lg:sticky lg:top-24 lg:block" suppressHydrationWarning>
          <AdSpace type="sidebar" />
        </aside> */}
      </div>

      {/* ── 2. BOTTOM CONTEXTUAL TOOL MESH ── */}
      {/* <AdSpace type="grid" /> */}
      <AdSpace />
    </div>
  );
}