"use client";

import { useMemo, useState } from "react";
import {
  AVATAR_PRESETS,
  PROFILE_CATEGORY_OPTIONS,
  TARGET_EXAM_OPTIONS,
  computeProfileCompletion,
  getInitials,
} from "@/features/prep/domain/profile";
import type { PrepUserProfileRecord } from "@/features/prep/repositories/profileRepository";
import { AvatarRing } from "@/features/prep/components/AvatarRing";

interface ProfileFormProps {
  initialProfile: PrepUserProfileRecord;
  email: string | null;
}

export function ProfileForm({ initialProfile, email }: ProfileFormProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName ?? "");
  const [targetExams, setTargetExams] = useState<string[]>(
    initialProfile.targetExams
  );
  const [attemptYear, setAttemptYear] = useState(
    initialProfile.attemptYear ? String(initialProfile.attemptYear) : ""
  );
  const [category, setCategory] = useState(initialProfile.category ?? "");
  const [age, setAge] = useState(
    initialProfile.age !== null ? String(initialProfile.age) : ""
  );
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [avatarKey, setAvatarKey] = useState(
    initialProfile.avatarKey ?? "saffron"
  );

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const parsedAttemptYear = attemptYear.trim()
    ? Number.parseInt(attemptYear.trim(), 10)
    : null;
  const parsedAge = age.trim() ? Number.parseInt(age.trim(), 10) : null;

  const liveCompletion = useMemo(
    () =>
      computeProfileCompletion({
        fullName,
        targetExams,
        attemptYear: Number.isInteger(parsedAttemptYear)
          ? parsedAttemptYear
          : null,
        category,
        age: Number.isInteger(parsedAge) ? parsedAge : null,
        phone,
      }),
    [fullName, targetExams, parsedAttemptYear, category, parsedAge, phone]
  );

  function toggleExam(value: string) {
    setTargetExams((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/prep/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || null,
          targetExams,
          attemptYear: attemptYear.trim()
            ? Number.parseInt(attemptYear.trim(), 10)
            : null,
          category: category.trim() || null,
          age: age.trim() ? Number.parseInt(age.trim(), 10) : null,
          phone: phone.trim() || null,
          avatarKey,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        profile?: PrepUserProfileRecord;
        error?: { message?: string };
      } | null;

      if (!res.ok || !data?.profile) {
        setStatusMsg({
          type: "error",
          text: data?.error?.message ?? "Could not save profile. Please check inputs.",
        });
        return;
      }

      setStatusMsg({ type: "success", text: "Profile saved." });
      window.dispatchEvent(
        new CustomEvent("prep-profile-updated", {
          detail: {
            completionPercent: data.profile.completionPercent,
            displayName: data.profile.fullName,
            avatarKey: data.profile.avatarKey,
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

  const initials = getInitials(fullName, email);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <AvatarRing
              initials={initials}
              avatarKey={avatarKey}
              percent={liveCompletion.percent}
              size={72}
              strokeWidth={4}
              textClassName="text-xl"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                My Profile
              </h1>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {email ?? "Signed-in Aspirant"}
              </p>
              <p className="mt-1.5 inline-flex items-center rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-[#FF6B00] ring-1 ring-orange-200">
                {liveCompletion.percent}% Complete
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {AVATAR_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => setAvatarKey(preset.key)}
                aria-label={`Avatar color ${preset.label}`}
                aria-pressed={avatarKey === preset.key}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold transition-transform ${preset.bgClass} ${
                  avatarKey === preset.key
                    ? "ring-2 ring-slate-900 ring-offset-2 scale-105"
                    : "opacity-80 hover:opacity-100"
                }`}
              >
                {initials.slice(0, 1)}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div>
            <label
              htmlFor="profile-full-name"
              className="block text-sm font-bold text-slate-900"
            >
              Full Name <span className="text-xs font-medium text-slate-500">(30%)</span>
            </label>
            <input
              id="profile-full-name"
              type="text"
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Deshmukh"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm font-bold text-slate-900">
              Target Exams <span className="text-xs font-medium text-slate-500">(30%)</span>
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
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#F97316] bg-orange-50 text-orange-900"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Optional Details
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-attempt-year"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Attempt Year (Optional)
                </label>
                <input
                  id="profile-attempt-year"
                  type="number"
                  min={2024}
                  max={2035}
                  value={attemptYear}
                  onChange={(e) => setAttemptYear(e.target.value)}
                  placeholder="e.g. 2026"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#F97316] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-category"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Category (Optional)
                </label>
                <select
                  id="profile-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#F97316] focus:outline-none"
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
                  className="block text-xs font-semibold text-slate-700"
                >
                  Age (Optional, 15–65)
                </label>
                <input
                  id="profile-age"
                  type="number"
                  min={15}
                  max={65}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 24"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#F97316] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Phone Number (Optional)
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#F97316] focus:outline-none"
                />
              </div>
            </div>
          </div>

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

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#FF6B00] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
