import React from 'react';
import Link from 'next/link';
import { ExamEvaluation } from '@/types/eligibility';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Info,
  FileCheck2,
  ArrowRight,
  Keyboard,
  Crop,
} from 'lucide-react';

export default function EligibilityCard({ exam }: { exam: ExamEvaluation }) {
  const isEligible = exam.status === 'eligible';
  const isConditional = exam.status === 'conditional';

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border bg-card transition-all ${
        isEligible || isConditional
          ? 'border-slate-200 shadow-xs hover:border-slate-300'
          : 'border-slate-200/70 bg-card/60 opacity-75'
      }`}
    >
      <div className="p-5">
        {/* Top Header & Status Pill */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              {exam.group}
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-ink mt-0.5">
              {exam.title}
            </h3>
          </div>

          {isEligible && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {exam.badgeText}
            </span>
          )}

          {isConditional && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
              <AlertCircle className="h-3.5 w-3.5" />
              {exam.badgeText}
            </span>
          )}

          {exam.status === 'ineligible' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 border border-red-200">
              <XCircle className="h-3.5 w-3.5" />
              {exam.badgeText}
            </span>
          )}
        </div>

        {/* Age Ceiling & Countdown Metric */}
        <div className="mt-3.5 flex flex-wrap items-center gap-4 rounded-xl bg-surface px-3.5 py-2.5 border border-slate-200/80">
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <Clock className="h-4 w-4 text-brand shrink-0" />
            {isEligible || isConditional ? (
              <span>
                {exam.yearsRemaining} {exam.yearsRemaining === 1 ? 'Year' : 'Years'} Remaining until upper age limit ({exam.maxAge} yrs)
              </span>
            ) : (
              <span className="text-muted">
                Official Age Window: {exam.minAge} to {exam.maxAge} Years
              </span>
            )}
          </div>
        </div>

        {/* Specific Post Notes */}
        {exam.notes.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {exam.notes.map((note, idx) => (
              <p key={idx} className="flex items-start gap-2 text-xs text-muted leading-relaxed">
                <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{note}</span>
              </p>
            ))}
          </div>
        )}

        {/* Missing / Required Document Banner */}
        {exam.documents.length > 0 && (
          <div className="mt-3.5 rounded-xl bg-blue-50/80 border border-blue-100 px-3.5 py-2.5 text-xs text-blue-950 space-y-1">
            {exam.documents.map((doc, idx) => (
              <div key={idx} className="flex items-start gap-2 font-medium">
                <FileCheck2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span>{doc}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contextual Bridge Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-surface/60 px-5 py-2.5 rounded-b-2xl">
        <div className="flex items-center gap-4">
          <Link
            href="/cut-off-history"
            className="inline-flex items-center gap-1 text-xs font-bold text-ink/80 hover:text-brand transition-colors"
          >
            Cut-off Trends
            <ArrowRight className="h-3 w-3" />
          </Link>

          {(isEligible || isConditional) && (
            <Link
              href="/photo-resizer"
              className="inline-flex items-center gap-1 text-xs font-bold text-ink/80 hover:text-brand transition-colors"
            >
              <Crop className="h-3 w-3 text-brand" />
              Prep Photo (20-50KB)
            </Link>
          )}
        </div>

        {exam.showTypingLink && (
          <Link
            href="/typing-simulator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1 text-xs font-bold text-white shadow-2xs hover:bg-brand/90 transition-colors"
          >
            <Keyboard className="h-3.5 w-3.5" />
            Launch Marathi Typing Test
          </Link>
        )}
      </div>
    </div>
  );
}