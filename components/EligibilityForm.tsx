import React from 'react';
import { CandidateProfile, Category, Gender, Qualification } from '@/types/eligibility';
import { CATEGORIES, QUALIFICATIONS } from '@/utils/eligibilityEngine';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

interface Props {
  profile: CandidateProfile;
  onChange: (updated: Partial<CandidateProfile>) => void;
  onReset: () => void;
}

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 50 }, (_, i) => String(CURRENT_YEAR - 17 - i));

export default function EligibilityForm({ profile, onChange, onReset }: Props) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-brand" />
          <h2 className="text-base font-bold text-ink">Candidate Profile</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="space-y-5">
        {/* 1. Date of Birth */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
            Date of Birth
          </label>
          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="Birth Day"
              value={profile.dobDay}
              onChange={(e) => onChange({ dobDay: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            >
              <option value="">Day</option>
              {DAYS.map((d) => (
                <option key={d} value={d}>{d.padStart(2, '0')}</option>
              ))}
            </select>

            <select
              aria-label="Birth Month"
              value={profile.dobMonth}
              onChange={(e) => onChange({ dobMonth: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            >
              <option value="">Month</option>
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label.slice(0, 3)}</option>
              ))}
            </select>

            <select
              aria-label="Birth Year"
              value={profile.dobYear}
              onChange={(e) => onChange({ dobYear: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
            >
              <option value="">Year</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* 2. Gender */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
            Gender
          </label>
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface p-1 border border-slate-200">
            {(['male', 'female', 'transgender'] as Gender[]).map((g) => {
              const active = profile.gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ gender: g })}
                  className={`min-h-[44px] rounded-lg py-1.5 text-xs font-bold capitalize transition-all ${
                    active
                      ? 'bg-card text-brand shadow-sm border border-slate-200/80'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Maharashtra Domicile */}
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5">
          <div>
            <span className="block text-sm font-bold text-ink">Maharashtra Domicile</span>
            <span className="text-xs text-muted">Required for state reservation</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.isDomicile}
            onClick={() => onChange({ isDomicile: !profile.isDomicile })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              profile.isDomicile ? 'bg-brand' : 'bg-slate-300'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                profile.isDomicile ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 4. Social Category */}
        <div>
          <label htmlFor="category-select" className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
            Social Category
          </label>
          <select
            id="category-select"
            value={profile.category}
            onChange={(e) => onChange({ category: e.target.value as Category })}
            className="w-full rounded-lg border border-slate-200 bg-surface px-3 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        {/* 5. Educational Qualification */}
        <div>
          <label htmlFor="qual-select" className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
            Highest Qualification
          </label>
          <select
            id="qual-select"
            value={profile.qualification}
            onChange={(e) => onChange({ qualification: e.target.value as Qualification })}
            className="w-full rounded-lg border border-slate-200 bg-surface px-3 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
          >
            {QUALIFICATIONS.map((q) => (
              <option key={q.value} value={q.value}>{q.label}</option>
            ))}
          </select>
        </div>

        {/* 6. Special Sub-Categories */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
            Special Parallel Reservations
          </label>
          <div className="space-y-2 rounded-xl border border-slate-200 bg-surface p-3">
            {[
              { key: 'isPwd', label: 'Benchmark Disability (PwD ≥ 40%)' },
              { key: 'isExServiceman', label: 'Ex-Serviceman' },
              { key: 'isSports', label: 'Meritorious Sportsperson' },
              { key: 'isGovtOrOrphan', label: 'MH Govt Employee / Orphan' },
            ].map((item) => {
              const checked = Boolean(profile[item.key as keyof CandidateProfile]);
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between cursor-pointer py-1 text-xs font-semibold text-ink select-none"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange({ [item.key]: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand accent-brand"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}