"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Lock, Mail, Search, ShieldCheck, X } from "lucide-react";
import {
  ATTEMPT_YEAR_OPTIONS,
  MAHARASHTRA_DISTRICTS,
  PREP_STAGE_OPTIONS,
  PROFILE_CATEGORY_OPTIONS,
  TARGET_EXAM_OPTIONS,
  computeProfileCompletion,
  formatMemberSince,
  getInitials,
  isValidIndianWhatsApp,
  normalizeIndianWhatsAppInput,
} from "@/features/prep/domain/profile";
import type { PrepUserProfileRecord } from "@/features/prep/repositories/profileRepository";
import { AvatarRing } from "@/features/prep/components/AvatarRing";

interface ProfileFormProps {
  initialProfile: PrepUserProfileRecord;
  email: string | null;
  authProvider?: "google" | "email";
  avatarUrl?: string | null;
  memberSince?: string | null;
}

interface ProfileFormSnapshot {
  fullName: string;
  targetExams: string[];
  attemptYear: number | null;
  prepStage: string;
  district: string;
  category: string;
  age: string;
  whatsappNumber: string;
  whatsappOptIn: boolean;
}

function toSnapshot(profile: {
  fullName: string | null;
  targetExams: string[];
  attemptYear: number | null;
  prepStage: string | null;
  district: string | null;
  category: string | null;
  age: number | string | null;
  whatsappNumber: string | null;
  whatsappOptIn: boolean;
}): ProfileFormSnapshot {
  return {
    fullName: (profile.fullName ?? "").trim(),
    targetExams: [...profile.targetExams].sort(),
    attemptYear: profile.attemptYear ?? null,
    prepStage: (profile.prepStage ?? "").trim(),
    district: (profile.district ?? "").trim(),
    category: (profile.category ?? "").trim(),
    age:
      profile.age !== null && profile.age !== undefined && profile.age !== ""
        ? String(profile.age).trim()
        : "",
    whatsappNumber: (profile.whatsappNumber ?? "").trim(),
    whatsappOptIn: Boolean(profile.whatsappOptIn),
  };
}

function snapshotsEqual(
  a: ProfileFormSnapshot,
  b: ProfileFormSnapshot
): boolean {
  return (
    a.fullName === b.fullName &&
    a.attemptYear === b.attemptYear &&
    a.prepStage === b.prepStage &&
    a.district === b.district &&
    a.category === b.category &&
    a.age === b.age &&
    a.whatsappNumber === b.whatsappNumber &&
    a.whatsappOptIn === b.whatsappOptIn &&
    a.targetExams.length === b.targetExams.length &&
    a.targetExams.every((v, idx) => v === b.targetExams[idx])
  );
}

function formatSavedTimestamp(raw: string | null): string {
  if (!raw) return "Not saved yet";
  const iso = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return raw;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function ProfileForm({
  initialProfile,
  email,
  authProvider = "email",
  avatarUrl = null,
  memberSince = null,
}: ProfileFormProps) {
  const effectiveEmail = email ?? initialProfile.email ?? "";
  const [fullName, setFullName] = useState(initialProfile.fullName ?? "");
  const [targetExams, setTargetExams] = useState<string[]>(
    initialProfile.targetExams
  );
  const [attemptYear, setAttemptYear] = useState<number | null>(
    initialProfile.attemptYear ?? null
  );
  const [prepStage, setPrepStage] = useState(initialProfile.prepStage ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialProfile.whatsappNumber ?? ""
  );
  const [whatsappOptIn, setWhatsappOptIn] = useState(
    initialProfile.whatsappOptIn
  );
  const [district, setDistrict] = useState(initialProfile.district ?? "");
  const [districtQuery, setDistrictQuery] = useState(
    initialProfile.district ?? ""
  );
  const [districtOpen, setDistrictOpen] = useState(false);
  const districtBoxRef = useRef<HTMLDivElement>(null);

  const [category, setCategory] = useState(initialProfile.category ?? "");
  const [age, setAge] = useState(
    initialProfile.age !== null ? String(initialProfile.age) : ""
  );

  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<ProfileFormSnapshot>(() =>
    toSnapshot(initialProfile)
  );
  const [lastSavedLabel, setLastSavedLabel] = useState(() =>
    formatSavedTimestamp(initialProfile.updatedAt)
  );
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!districtOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        districtBoxRef.current &&
        !districtBoxRef.current.contains(e.target as Node)
      ) {
        setDistrictOpen(false);
        setDistrictQuery(district);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDistrictOpen(false);
        setDistrictQuery(district);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [districtOpen, district]);

  const filteredDistricts = useMemo(() => {
    const q = districtQuery.trim().toLowerCase();
    if (!q || q === district.toLowerCase()) {
      return [...MAHARASHTRA_DISTRICTS];
    }
    return MAHARASHTRA_DISTRICTS.filter((d) => d.toLowerCase().includes(q));
  }, [districtQuery, district]);

  const normalizedWhatsApp = useMemo(
    () => normalizeIndianWhatsAppInput(whatsappNumber),
    [whatsappNumber]
  );

  const liveCompletion = useMemo(
    () =>
      computeProfileCompletion({
        fullName,
        targetExams,
        attemptYear,
        prepStage,
        whatsappNumber: isValidIndianWhatsApp(normalizedWhatsApp)
          ? normalizedWhatsApp
          : null,
      }),
    [fullName, targetExams, attemptYear, prepStage, normalizedWhatsApp]
  );

  const isDirty = useMemo(
    () =>
      !snapshotsEqual(
        savedSnapshot,
        toSnapshot({
          fullName,
          targetExams,
          attemptYear,
          prepStage,
          district,
          category,
          age,
          whatsappNumber,
          whatsappOptIn,
        })
      ),
    [
      savedSnapshot,
      fullName,
      targetExams,
      attemptYear,
      prepStage,
      district,
      category,
      age,
      whatsappNumber,
      whatsappOptIn,
    ]
  );

  function toggleExam(value: string) {
    setTargetExams((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);

    const trimmedWa = whatsappNumber.trim();
    let waPayload: string | null = null;
    if (trimmedWa) {
      const normalized = normalizeIndianWhatsAppInput(trimmedWa);
      if (!isValidIndianWhatsApp(normalized)) {
        setStatusMsg({
          type: "error",
          text: "Please enter a valid 10-digit WhatsApp number (or leave it blank).",
        });
        return;
      }
      waPayload = normalized;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/prep/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || null,
          targetExams,
          attemptYear,
          prepStage: prepStage.trim() || null,
          district: district.trim() || null,
          category: category.trim() || null,
          age: age.trim() ? Number.parseInt(age.trim(), 10) : null,
          whatsappNumber: waPayload,
          whatsappOptIn: Boolean(waPayload && whatsappOptIn),
          onboardingCompleted: true,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        profile?: PrepUserProfileRecord;
        error?: { message?: string };
      } | null;

      if (!res.ok || !data?.profile) {
        setStatusMsg({
          type: "error",
          text:
            data?.error?.message ??
            "Could not save profile. Please check inputs.",
        });
        return;
      }

      setWhatsappNumber(data.profile.whatsappNumber ?? "");
      setWhatsappOptIn(data.profile.whatsappOptIn);
      setSavedSnapshot(toSnapshot(data.profile));
      setLastSavedLabel("Just now");
      setStatusMsg({ type: "success", text: "Profile saved successfully." });

      window.dispatchEvent(
        new CustomEvent("prep-profile-updated", {
          detail: {
            completionPercent: data.profile.completionPercent,
            displayName: data.profile.fullName,
            avatarKey: data.profile.avatarKey,
            onboardingCompleted: data.profile.onboardingCompleted,
          },
        })
      );
    } catch {
      setStatusMsg({
        type: "error",
        text: "Network error while saving profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  const initials = getInitials(fullName, effectiveEmail);
  const resolvedMemberSince =
    memberSince ?? formatMemberSince(initialProfile.createdAt);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="space-y-5">
        {/* A. Top Identity Header Card */}
        <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <AvatarRing
                initials={initials}
                avatarKey={initialProfile.avatarKey}
                avatarUrl={avatarUrl}
                percent={liveCompletion.percent}
                size={72}
                strokeWidth={4}
                textClassName="text-xl"
              />
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {fullName.trim() || "Aspirant Profile"}
                </h1>
                <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                  {effectiveEmail || "Signed-in Aspirant"}
                </p>

                <div className="mt-3 max-w-md">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-[#FF6B00] tabular-nums">
                      {liveCompletion.percent}% Complete
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {liveCompletion.percent === 100
                        ? "All milestones completed"
                        : "Profile progress"}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Profile completion"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={liveCompletion.percent}
                    className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-100"
                  >
                    <div
                      className="h-full rounded-full bg-[#FF6B00] transition-[width] duration-300 ease-out"
                      style={{ width: `${liveCompletion.percent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Account Meta */}
            <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
              <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50/80 px-3 py-1.5 text-xs font-semibold text-slate-800">
                {authProvider === "google" ? (
                  <svg
                    className="h-3.5 w-3.5 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                ) : (
                  <Mail className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                )}
                <span>
                  {authProvider === "google"
                    ? "Google Connected"
                    : "Email Connected"}
                </span>
              </div>
              {resolvedMemberSince && (
                <p className="text-[11px] font-medium text-slate-500">
                  Member since {resolvedMemberSince}
                </p>
              )}
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* B. Section 1 — Core Aspirant Profile */}
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3.5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Core Aspirant Profile
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Powers your personalized PYQ defaults and exam readiness score.
                </p>
              </div>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
                Core 80%
              </span>
            </div>

            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <div className="flex h-5 items-center justify-between gap-2">
                    <label
                      htmlFor="profile-full-name"
                      className="text-xs leading-5 font-bold text-slate-800"
                    >
                      Full Name{" "}
                      <span className="font-medium text-slate-500">(+30%)</span>
                    </label>
                  </div>
                  <input
                    id="profile-full-name"
                    type="text"
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Deshmukh"
                    className="min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex h-5 items-center justify-between gap-2">
                    <label
                      htmlFor="profile-email"
                      className="text-xs leading-5 font-bold text-slate-800"
                    >
                      Email Address
                    </label>
                    <span className="inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 text-[10px] leading-none font-semibold text-emerald-800">
                      <Lock className="h-[5px] w-[5px] shrink-0" aria-hidden="true" />
                      <span>
                        {authProvider === "google"
                          ? "Verified via Google"
                          : "Verified"}
                      </span>
                    </span>
                  </div>
                  <input
                    id="profile-email"
                    type="email"
                    readOnly
                    value={effectiveEmail}
                    aria-readonly="true"
                    className="min-h-[44px] w-full cursor-not-allowed rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-slate-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Target Exams{" "}
                  <span className="font-medium text-slate-500">(+30%)</span>
                </span>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select one or more MPSC exams you are preparing for.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {TARGET_EXAM_OPTIONS.map((opt) => {
                    const selected = targetExams.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleExam(opt.value)}
                        className={`min-h-[42px] cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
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
                  Target Attempt Year{" "}
                  <span className="font-medium text-slate-500">(+10%)</span>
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
                        className={`min-h-[42px] cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold tabular-nums transition-colors ${
                          selected
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                        }`}
                      >
                        {selected ? "✓ " : ""}
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* C. Section 2 — Planning & Communication */}
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3.5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Planning &amp; Communication
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Optional details for official exam notifications and regional
                  insights.
                </p>
              </div>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                Optional · +20%
              </span>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="profile-whatsapp"
                  className="block text-xs font-bold text-slate-800"
                >
                  WhatsApp Number{" "}
                  <span className="font-medium text-slate-500">
                    (Optional · +20%)
                  </span>
                </label>
                <div className="mt-1.5 flex min-h-[44px] max-w-sm items-center overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-orange-500">
                  <span className="border-r border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-semibold text-slate-600">
                    +91
                  </span>
                  <input
                    id="profile-whatsapp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={whatsappNumber}
                    onChange={(e) =>
                      setWhatsappNumber(
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="98XXXXXXXX"
                    className="min-h-[44px] w-full px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:outline-none"
                  />
                </div>
                <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={whatsappOptIn}
                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-stone-300 accent-[#FF6B00]"
                  />
                  <span>
                    Receive exam dates, official answer key alerts &amp; free
                    PDFs on WhatsApp
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-prep-stage"
                    className="block text-xs font-bold text-slate-800"
                  >
                    Preparation Stage{" "}
                    <span className="font-medium text-slate-500">(+10%)</span>
                  </label>
                  <select
                    id="profile-prep-stage"
                    value={prepStage}
                    onChange={(e) => setPrepStage(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  >
                    <option value="">Select preparation stage</option>
                    {PREP_STAGE_OPTIONS.map((stage) => (
                      <option key={stage.value} value={stage.value}>
                        {stage.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Searchable District Dropdown */}
                <div ref={districtBoxRef} className="relative">
                  <label
                    htmlFor="profile-district"
                    className="block text-xs font-bold text-slate-800"
                  >
                    Home District (Maharashtra){" "}
                    <span className="font-medium text-slate-500">
                      (Optional)
                    </span>
                  </label>
                  <div className="mt-1.5 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 focus-within:border-orange-500">
                    <Search
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="profile-district"
                      type="text"
                      role="combobox"
                      aria-expanded={districtOpen}
                      aria-controls="district-listbox"
                      aria-autocomplete="list"
                      value={districtQuery}
                      onFocus={() => setDistrictOpen(true)}
                      onChange={(e) => {
                        setDistrictQuery(e.target.value);
                        setDistrictOpen(true);
                        if (!e.target.value.trim()) {
                          setDistrict("");
                        }
                      }}
                      placeholder="Search district (e.g. Pune)"
                      className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    {district && (
                      <button
                        type="button"
                        aria-label="Clear district"
                        onClick={() => {
                          setDistrict("");
                          setDistrictQuery("");
                          setDistrictOpen(false);
                        }}
                        className="shrink-0 cursor-pointer rounded p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Toggle district list"
                      onClick={() => setDistrictOpen((prev) => !prev)}
                      className="shrink-0 cursor-pointer rounded p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          districtOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {districtOpen && (
                    <ul
                      id="district-listbox"
                      role="listbox"
                      aria-label="Maharashtra Districts"
                      className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-lg"
                    >
                      {filteredDistricts.length === 0 ? (
                        <li className="px-3 py-2 text-xs text-slate-500">
                          No matching district
                        </li>
                      ) : (
                        filteredDistricts.map((item) => {
                          const isSelected = district === item;
                          return (
                            <li key={item}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setDistrict(item);
                                  setDistrictQuery(item);
                                  setDistrictOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                                  isSelected
                                    ? "bg-orange-50 font-semibold text-orange-700"
                                    : "text-slate-700 hover:bg-stone-50"
                                }`}
                              >
                                <span>{item}</span>
                                {isSelected && <Check className="h-3.5 w-3.5" />}
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  )}
                </div>
              </div>

              {/* Category & Age in 2-column grid at the bottom */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-category"
                    className="block text-xs font-bold text-slate-800"
                  >
                    Category{" "}
                    <span className="font-medium text-slate-500">
                      (Optional)
                    </span>
                  </label>
                  <select
                    id="profile-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  >
                    <option value="">Prefer not to say</option>
                    {PROFILE_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="profile-age"
                    className="block text-xs font-bold text-slate-800"
                  >
                    Age{" "}
                    <span className="font-medium text-slate-500">
                      (Optional, 15–65)
                    </span>
                  </label>
                  <input
                    id="profile-age"
                    type="number"
                    min={15}
                    max={65}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 24"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {statusMsg && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                statusMsg.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {/* D. Footer Action Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="space-y-1 text-xs text-slate-500">
              <p className="font-medium text-slate-600">
                Last saved: <span className="tabular-nums">{lastSavedLabel}</span>
              </p>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Your number is never shared with third parties.</span>
              </p>
            </div>

            <button
              type="submit"
              disabled={saving || !isDirty}
              className="min-h-[44px] cursor-pointer rounded-xl bg-[#FF6B00] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
