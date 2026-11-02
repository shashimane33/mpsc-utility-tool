'use client';

import React, { useMemo, useState } from 'react';
import { CandidateProfile } from '@/types/eligibility';
import {
  calculateAgeOnCutoff,
  evaluateAllExams,
  REF_MONTHS,
  REF_YEARS,
} from '@/utils/eligibilityEngine';
import EligibilityForm from '@/components/EligibilityForm';
import EligibilityCard from '@/components/EligibilityCard';
import EligibilitySeoGuide from '@/components/EligibilitySeoGuide';
import { AdSpace } from '@/components/AdSpace';
import { CalendarCheck, CalendarClock, Sparkles, UserCheck } from 'lucide-react';

const INITIAL_PROFILE: CandidateProfile = {
  dobDay: '',
  dobMonth: '',
  dobYear: '',
  gender: 'male',
  isDomicile: true,
  category: 'open',
  isPwd: false,
  isExServiceman: false,
  isSports: false,
  isGovtOrOrphan: false,
  qualification: 'any_graduate',
};

export default function EligibilityCalculatorPage() {
  const [profile, setProfile] = useState<CandidateProfile>(INITIAL_PROFILE);
  const [refMonth, setRefMonth] = useState<number>(3); // April (0-indexed)
  const [refYear, setRefYear] = useState<number>(REF_YEARS[0]);

  const updateProfile = (updated: Partial<CandidateProfile>) => {
    setProfile((prev) => ({ ...prev, ...updated }));
  };

  const resetProfile = () => {
    setProfile(INITIAL_PROFILE);
    setRefMonth(3);
    setRefYear(REF_YEARS[0]);
  };

  const cutoffDate = useMemo(() => new Date(refYear, refMonth, 1), [refYear, refMonth]);

  const exactAge = useMemo(
    () => calculateAgeOnCutoff(profile.dobDay, profile.dobMonth, profile.dobYear, cutoffDate),
    [profile.dobDay, profile.dobMonth, profile.dobYear, cutoffDate]
  );

  const evaluations = useMemo(() => {
    if (!exactAge) return [];
    return evaluateAllExams(profile, exactAge, cutoffDate);
  }, [profile, exactAge, cutoffDate]);

  const eligibleCount = evaluations.filter(
    (e) => e.status === 'eligible' || e.status === 'conditional'
  ).length;

  const formattedCutoff = cutoffDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Compact Header */}
      <div className="mb-6 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <CalendarCheck className="h-6 w-6 text-brand shrink-0" strokeWidth={2} />
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
            MPSC Multi-Exam Eligibility Engine
          </h1>
        </div>
        <p className="mt-1 text-xs sm:text-sm text-muted max-w-3xl leading-relaxed">
          Enter your candidate profile once to instantly cross-verify your age, reservation relaxations, and degree eligibility across all major Maharashtra Public Service Commission cadres.
        </p>
      </div>

      {/* Bounded Split-Screen Workspace:
          - Mobile (<lg): Normal vertical stacking, no nested scrollbars.
          - Desktop (lg+): 680px bounded height where Left & Right columns scroll independently. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:h-[680px]">
        
        {/* Left Column: Independently Scrollable Form + Ad Below Profile Card */}
        <div className="lg:col-span-4 lg:h-full lg:overflow-y-auto lg:pr-2 space-y-4 scrollbar-thin">
          <EligibilityForm
            profile={profile}
            onChange={updateProfile}
            onReset={resetProfile}
          />

          {/* Compact Ad Slot directly below Profile Card (Desktop) */}
          <div className="hidden lg:block rounded-2xl border border-slate-200/80 bg-card p-3">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-muted/60 text-center mb-1.5">
              Sponsored
            </span>
            <div className="overflow-hidden rounded-xl flex justify-center">
              <AdSpace type="bottom" />
            </div>
          </div>
        </div>

        {/* Right Column: Independently Scrollable Output Matrix */}
        <div className="lg:col-span-8 lg:h-full lg:overflow-y-auto lg:pl-1 space-y-4 scrollbar-thin">
          
          {/* Sticky Cutoff Reference Bar inside Right Scroll Pane */}
          <div className=" lg:sticky lg:top-0 z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200 bg-card/95 backdrop-blur-sm p-4 shadow-sm">
            <div className="flex items-start sm:items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">Notification Cutoff Reference Date</h2>
                <p className="text-xs text-muted">
                  MPSC calculates age as of the 1st of a specified month (usually Jan 1, Apr 1, or Aug 1).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Reference Cutoff Month"
                value={refMonth}
                onChange={(e) => setRefMonth(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-xs font-bold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
              >
                {REF_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Reference Cutoff Year"
                value={refYear}
                onChange={(e) => setRefYear(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-xs font-bold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
              >
                {REF_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!exactAge ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-card px-6 py-20 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand mb-4">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-extrabold text-ink">
                Enter your Date of Birth to start
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-muted leading-relaxed">
                Select your birth date, category, and degree on the left to generate your personalized MPSC eligibility matrix as of <strong>{formattedCutoff}</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-4 pb-2">
              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-card p-4 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand font-extrabold text-base">
                    {exactAge.years}y
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      Exact Age as of {formattedCutoff}
                    </span>
                    <p className="text-base font-extrabold text-ink">
                      {exactAge.years} Years, {exactAge.months} Months, {exactAge.days} Days
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2 border border-slate-200">
                  <UserCheck className="h-4 w-4 text-brand" />
                  <span className="text-xs font-bold text-ink">
                    Eligible for {eligibleCount} of {evaluations.length} Exam Streams
                  </span>
                </div>
              </div>

              {/* Exam Cards Grid */}
              <div className="grid grid-cols-1 gap-4">
                {evaluations.map((exam) => (
                  <EligibilityCard key={exam.id} exam={exam} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile-Only Ad Slot (Shows cleanly after results before SEO section on phones) */}
      <div className="mt-8 lg:hidden rounded-2xl border border-slate-200/80 bg-card p-3">
        <span className="block text-[10px] font-bold uppercase tracking-widest text-muted/60 text-center mb-1.5">
          Sponsored
        </span>
        <div className="overflow-hidden rounded-xl flex justify-center">
          <AdSpace type="bottom" />
        </div>
      </div>

      {/* Clean SEO Guide Section Below the Fold */}
      <EligibilitySeoGuide />
    </main>
  );
}