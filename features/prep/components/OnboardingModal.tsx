"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ATTEMPT_YEAR_OPTIONS,
  TARGET_EXAM_OPTIONS,
  isValidIndianWhatsApp,
  normalizeIndianWhatsAppInput,
} from "@/features/prep/domain/profile";
import type { PrepUserProfileRecord } from "@/features/prep/repositories/profileRepository";

export interface PrepMePayload {
  user?: {
    id?: string;
    email?: string | null;
    provider?: "google" | "email";
    avatarUrl?: string | null;
  };
  profileCompletionPercent?: number;
  displayName?: string | null;
  avatarKey?: string | null;
  onboardingCompleted?: boolean;
  targetExams?: string[];
  attemptYear?: number | null;
}

export const PREP_ME_EVENT = "prep-me-loaded";
const PREP_ME_CACHE_TTL_MS = 30_000;

let latestPrepMePayload: PrepMePayload | null = null;
let latestPrepMeFetchedAt = 0;
let inFlightPrepMePromise: Promise<PrepMePayload | null> | null = null;

export function publishPrepMe(payload: PrepMePayload | null) {
  latestPrepMePayload = payload;
  latestPrepMeFetchedAt = payload ? Date.now() : 0;
  if (!payload) {
    inFlightPrepMePromise = null;
  }
  if (typeof window !== "undefined" && payload) {
    window.dispatchEvent(
      new CustomEvent<PrepMePayload>(PREP_ME_EVENT, { detail: payload })
    );
  }
}

export function invalidatePrepMeCache() {
  latestPrepMeFetchedAt = 0;
  inFlightPrepMePromise = null;
}

export async function fetchPrepMeOnce(options?: {
  force?: boolean;
}): Promise<PrepMePayload | null> {
  if (typeof fetch !== "function") return null;

  const force = options?.force === true;
  if (
    !force &&
    latestPrepMePayload &&
    Date.now() - latestPrepMeFetchedAt < PREP_ME_CACHE_TTL_MS
  ) {
    return latestPrepMePayload;
  }

  if (!force && inFlightPrepMePromise) {
    return inFlightPrepMePromise;
  }

  let requestPromise: Promise<PrepMePayload | null> | null = null;
  requestPromise = (async () => {
    try {
      const res = await fetch("/api/prep/me", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as PrepMePayload;
      publishPrepMe(data);
      return data;
    } catch {
      return null;
    } finally {
      if (inFlightPrepMePromise === requestPromise) {
        inFlightPrepMePromise = null;
      }
    }
  })();

  inFlightPrepMePromise = requestPromise;
  return requestPromise;
}

export function OnboardingModal() {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState("");
  const [targetExams, setTargetExams] = useState<string[]>([]);
  const [attemptYear, setAttemptYear] = useState<number | null>(null);
  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSuppressedRoute =
    pathname === "/prep/profile" ||
    pathname.startsWith("/prep/attempts/") ||
    pathname === "/prep/sample" ||
    pathname.startsWith("/prep/sample/");

  useEffect(() => {
    const applyPayload = (payload: PrepMePayload | null | undefined) => {
      if (!payload || payload.onboardingCompleted !== false) {
        return;
      }
      setFullName((prev) => prev || payload.displayName || "");
      setTargetExams((prev) =>
        prev.length > 0 ? prev : (payload.targetExams ?? [])
      );
      setAttemptYear((prev) => prev ?? payload.attemptYear ?? null);
      setOpen(true);
    };

    applyPayload(latestPrepMePayload);

    const handleMeLoaded = (event: Event) => {
      const detail = (event as CustomEvent<PrepMePayload>).detail;
      applyPayload(detail);
    };

    const handleProfileUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ onboardingCompleted?: boolean }>
      ).detail;
      if (detail?.onboardingCompleted) {
        if (latestPrepMePayload) {
          latestPrepMePayload = {
            ...latestPrepMePayload,
            onboardingCompleted: true,
          };
        }
        setOpen(false);
      }
    };

    window.addEventListener(PREP_ME_EVENT, handleMeLoaded);
    window.addEventListener("prep-profile-updated", handleProfileUpdated);

    return () => {
      window.removeEventListener(PREP_ME_EVENT, handleMeLoaded);
      window.removeEventListener("prep-profile-updated", handleProfileUpdated);
    };
  }, []);

  if (!open || isSuppressedRoute) {
    return null;
  }

  function toggleExam(value: string) {
    setTargetExams((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  async function submitOnboarding(payload: Record<string, unknown>) {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/prep/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        profile?: PrepUserProfileRecord;
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setErrorMsg(
          data?.error?.message ?? "Could not save preferences. Please retry."
        );
        return;
      }

      setOpen(false);
      if (data?.profile) {
        window.dispatchEvent(
          new CustomEvent("prep-profile-updated", {
            detail: {
              completionPercent: data.profile.completionPercent,
              displayName: data.profile.fullName,
              avatarKey: data.profile.avatarKey,
              onboardingCompleted: true,
            },
          })
        );
      }
    } catch {
      setErrorMsg("Network error. Please retry or click Skip for now.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSkip() {
    if (step === 2) {
      await submitOnboarding({
        fullName: fullName.trim() || null,
        targetExams,
        attemptYear,
        onboardingCompleted: true,
      });
      return;
    }
    await submitOnboarding({ onboardingCompleted: true });
  }

  async function handleComplete() {
    const trimmedWa = whatsappInput.trim();
    let normalizedWa: string | null = null;
    if (trimmedWa) {
      normalizedWa = normalizeIndianWhatsAppInput(trimmedWa);
      if (!isValidIndianWhatsApp(normalizedWa)) {
        setErrorMsg("Enter a valid 10-digit WhatsApp number, or leave it blank.");
        return;
      }
    }

    if (whatsappOptIn && !normalizedWa) {
      setErrorMsg(
        "Enter your 10-digit WhatsApp number above, or uncheck alerts to continue."
      );
      return;
    }

    await submitOnboarding({
      fullName: fullName.trim() || null,
      targetExams,
      attemptYear,
      whatsappNumber: normalizedWa,
      whatsappOptIn: Boolean(normalizedWa && whatsappOptIn),
      onboardingCompleted: true,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-orange-700">
            Step {step} of 2
          </span>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSkip()}
            className="min-h-[36px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            Skip for now
          </button>
        </div>

        {step === 1 ? (
          <div className="mt-4">
            <h2
              id="onboarding-modal-title"
              className="text-xl font-bold tracking-tight text-slate-900"
            >
              Personalize your MPSC Prep
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Takes 15 seconds. Helps us tailor PYQ filters &amp; analytics.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="onboarding-full-name"
                  className="block text-xs font-bold text-slate-800"
                >
                  Full Name
                </label>
                <input
                  id="onboarding-full-name"
                  type="text"
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Deshmukh"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Target Exams
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TARGET_EXAM_OPTIONS.map((opt) => {
                    const selected = targetExams.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleExam(opt.value)}
                        className={`min-h-[40px] cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                        }`}
                      >
                        {selected ? "✓ " : ""}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Target Attempt Year
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ATTEMPT_YEAR_OPTIONS.map((yr) => {
                    const selected = attemptYear === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setAttemptYear((prev) => (prev === yr ? null : yr))
                        }
                        className={`min-h-[40px] cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                          selected
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-stone-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(2);
                }}
                className="min-h-[44px] cursor-pointer rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
              >
                Continue →
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <h2
              id="onboarding-modal-title"
              className="text-xl font-bold tracking-tight text-slate-900"
            >
              Exam Alerts &amp; Updates (Optional)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Get official MPSC notifications, answer keys &amp; free mock drops.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="onboarding-whatsapp"
                  className="block text-xs font-bold text-slate-800"
                >
                  WhatsApp Number (Optional)
                </label>
                <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-orange-500">
                  <span className="border-r border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-semibold text-slate-600">
                    +91
                  </span>
                  <input
                    id="onboarding-whatsapp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={whatsappInput}
                    onChange={(e) => {
                      setErrorMsg(null);
                      setWhatsappInput(
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      );
                    }}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs leading-relaxed text-slate-700">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => {
                    setErrorMsg(null);
                    setWhatsappOptIn(e.target.checked);
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 accent-[#FF6B00]"
                />
                <span>
                  Send me MPSC exam alerts, answer key updates, and study
                  resources on WhatsApp.
                </span>
              </label>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setErrorMsg(null);
                  setStep(1);
                }}
                className="min-h-[40px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                ← Back
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSkip()}
                  className="min-h-[40px] cursor-pointer rounded-lg px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                >
                  Skip for now
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleComplete()}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Start Practicing"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
