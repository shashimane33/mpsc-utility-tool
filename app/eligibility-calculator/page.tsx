// app/eligibility-calculator/page.tsx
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
import  AdSpace from '@/components/AdSpace';
import { CalendarCheck, CalendarClock, Sparkles, UserCheck, Zap } from 'lucide-react';
import ToolLinkMesh from '@/components/ToolLinkMesh';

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

const SAMPLE_PRESETS: { label: string; desc: string; data: Partial<CandidateProfile> }[] = [
  {
    label: '24yr OBC Graduate',
    desc: 'Rajyaseva & Group B/C',
    data: { dobDay: '15', dobMonth: '6', dobYear: '2001', category: 'obc', qualification: 'any_graduate', isDomicile: true },
  },
  {
    label: '33yr Open Aspirant',
    desc: 'PSI 31yr vs Rajyaseva cap',
    data: { dobDay: '10', dobMonth: '3', dobYear: '1993', category: 'open', qualification: 'any_graduate', isDomicile: true },
  },
  {
    label: '23yr B.Tech Engineer',
    desc: 'Unlocks MH Eng Services',
    data: { dobDay: '8', dobMonth: '4', dobYear: '2003', category: 'ews', qualification: 'engineering', isDomicile: true },
  },
];

export default function EligibilityCalculatorPage() {
  const [profile, setProfile] = useState<CandidateProfile>(INITIAL_PROFILE);
  const [refMonth, setRefMonth] = useState<number>(3); // April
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
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Enterprise Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-card text-brand shadow-2xs mt-0.5">
            <CalendarCheck className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">
              MPSC Age &amp; Category Eligibility Engine
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-muted max-w-3xl leading-relaxed">
              Verify your exact age window, reservation relaxations, and degree eligibility across all 7 major Maharashtra Public Service Commission cadres instantly.
            </p>
          </div>
        </div>
      </header>

      {/* Bounded Split-Screen Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:h-[720px]">
        {/* Left Column: Form */}
        <div className="lg:col-span-4 lg:h-full lg:overflow-y-auto lg:pr-2 space-y-4">
          <EligibilityForm
            profile={profile}
            onChange={updateProfile}
            onReset={resetProfile}
          />
        </div>

        {/* Right Column: Dynamic Matrix */}
        <div className="lg:col-span-8 lg:h-full lg:overflow-y-auto lg:pl-1 space-y-4">
          <div className="lg:sticky lg:top-0 z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200 bg-card/95 backdrop-blur-md p-5 shadow-xs">
            <div className="flex items-start sm:items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface border border-slate-200 text-brand">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-ink truncate">Cutoff Reference Date</h2>
                <p className="text-[11px] font-medium text-muted truncate">
                  Age limits are calculated precisely on this exact date.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Reference Month"
                value={refMonth}
                onChange={(e) => setRefMonth(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-surface px-3.5 py-2 text-xs font-bold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-slate-900/10 cursor-pointer"
              >
                {REF_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>

              <select
                aria-label="Reference Year"
                value={refYear}
                onChange={(e) => setRefYear(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-surface px-3.5 py-2 text-xs font-bold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-slate-900/10 cursor-pointer"
              >
                {REF_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {!exactAge ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-card px-6 py-16 text-center shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-surface text-brand mb-4 shadow-2xs">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-ink">
                Select your Birth Date to generate matrix
              </h2>
              <p className="mt-1.5 max-w-md text-xs font-medium text-muted leading-relaxed">
                Enter your details to evaluate all MPSC streams as of <strong className="text-ink">{formattedCutoff}</strong>, or try a preset below:
              </p>

              <div className="mt-6 w-full max-w-xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                {SAMPLE_PRESETS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => updateProfile(sample.data)}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-surface p-3.5 transition-all hover:border-slate-300 hover:bg-card hover:shadow-sm text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1 w-full mb-1">
                      <span className="text-xs font-extrabold text-ink group-hover:text-brand truncate">
                        {sample.label}
                      </span>
                      <Zap className="h-3.5 w-3.5 text-brand shrink-0 opacity-50 group-hover:opacity-100" />
                    </div>
                    <span className="text-[11px] font-medium text-muted leading-snug">
                      {sample.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-surface text-brand font-black text-lg shadow-2xs">
                    {exactAge.years}y
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted block mb-0.5">
                      Exact Age as of {formattedCutoff}
                    </span>
                    <p className="text-base font-black text-ink">
                      {exactAge.years} Years, {exactAge.months} Months, {exactAge.days} Days
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 border border-emerald-200">
                  <UserCheck className="h-4 w-4 text-emerald-700" />
                  <span className="text-xs font-extrabold text-emerald-900">
                    Eligible for {eligibleCount} of {evaluations.length} Streams
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {evaluations.map((exam) => (
                  <EligibilityCard key={exam.id} exam={exam} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <EligibilitySeoGuide />
      <ToolLinkMesh currentPath="/eligibility-calculator" />
      <AdSpace />
    </main>
  );
}