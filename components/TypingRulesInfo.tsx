import React from 'react';
import { ShieldAlert, Keyboard, TerminalSquare, AlertTriangle } from 'lucide-react';

export default function TypingRulesInfo() {
  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-card p-5 sm:p-6 shadow-xs">
      <div>
        <h2 className="text-lg font-extrabold text-ink">
          MPSC Typing Skill Test: Rules &amp; Calculation
        </h2>
        <p className="mt-1 text-xs sm:text-sm font-medium text-muted leading-relaxed">
          The MPSC Tax Assistant and Clerk-Typist skill tests severely penalize inaccuracies. Speed is irrelevant if your error rate exceeds the official limit.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <Keyboard className="h-4 w-4 text-brand" />
            <h3 className="text-sm font-extrabold text-ink">Speed &amp; Layout</h3>
          </div>
          <ul className="space-y-2.5 text-xs font-semibold text-muted">
            <li className="flex justify-between border-b border-slate-200 pb-1.5">
              <span>English Requirement</span>
              <strong className="text-ink">40 WPM</strong>
            </li>
            <li className="flex justify-between border-b border-slate-200 pb-1.5">
              <span>Marathi Requirement</span>
              <strong className="text-ink">30 WPM</strong>
            </li>
            <li className="pt-1">
              <strong className="text-ink block">Mandatory Keyboard:</strong>
              Marathi requires the <span className="font-extrabold text-brand">Remington Unicode</span> layout. Phonetic typing is prohibited.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <h3 className="text-sm font-extrabold text-red-950">The 7% Disqualification Rule</h3>
          </div>
          <p className="text-[11px] sm:text-xs font-medium text-red-900 leading-relaxed mb-2.5">
            The most critical aspect of the MPSC typing test is the strict error limit. You are permitted a maximum error margin of <strong className="font-extrabold">7%</strong>.
          </p>
          <p className="text-[11px] sm:text-xs font-extrabold text-red-950">
            If total mistakes exceed 7%, you are immediately disqualified, regardless of how high your Gross WPM is.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-surface p-4">
        <div className="flex items-center gap-2 mb-3">
          <TerminalSquare className="h-4 w-4 text-brand" />
          <h3 className="text-sm font-extrabold text-ink">How MPSC Calculates WPM</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border border-slate-200 bg-card p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted mb-0.5">Standard Word</div>
            <div className="font-mono text-sm font-black text-brand">1 Word = 5 Keys</div>
            <div className="text-[10px] font-medium text-muted mt-1">Includes spaces/punctuation.</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-card p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted mb-0.5">Gross WPM</div>
            <div className="font-mono text-sm font-black text-brand">(Keys ÷ 5) ÷ Mins</div>
            <div className="text-[10px] font-medium text-muted mt-1">Total raw speed.</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-card p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted mb-0.5">Net WPM (Final)</div>
            <div className="font-mono text-sm font-black text-emerald-700">Gross WPM - Errors</div>
            <div className="text-[10px] font-medium text-muted mt-1">Deductions applied per min.</div>
          </div>
        </div>
      </div>
    </section>
  );
}