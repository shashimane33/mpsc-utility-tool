import React from 'react';
import { ShieldAlert, Award, CheckCircle2, HelpCircle, ChevronDown } from 'lucide-react';

const AGE_TABLE = [
  { cadre: 'Rajyaseva (Group A & B Gazetted)', min: '19 Yrs', open: '38 Yrs', reserved: '43 Yrs', pwd: '45 Yrs' },
  { cadre: 'Combined Group B (ASO / STI)', min: '19 Yrs', open: '38 Yrs', reserved: '43 Yrs', pwd: '45 Yrs' },
  { cadre: 'Sub-Registrar (Group B)', min: '20 Yrs', open: '38 Yrs', reserved: '43 Yrs', pwd: '45 Yrs' },
  { cadre: 'Police Sub-Inspector (PSI)', min: '19 Yrs', open: '31 Yrs', reserved: '34 Yrs', pwd: 'N/A' },
  { cadre: 'Combined Group C (Clerk / Tax Asst)', min: '19 Yrs', open: '38 Yrs', reserved: '43 Yrs', pwd: '45 Yrs' },
  { cadre: 'Engineering & Agri Services (MES)', min: '19 Yrs', open: '38 Yrs', reserved: '43 Yrs', pwd: '45 Yrs' },
];

const FAQS = [
  {
    q: 'How is the cutoff date for MPSC age calculation decided?',
    a: 'MPSC specifies an exact reference date in every official advertisement—most commonly 1st January, 1st April, or the 1st day of the notification month. Your chronological age on that exact date determines eligibility.',
  },
  {
    q: 'Is there a limit on the number of attempts in MPSC exams?',
    a: 'Unlike UPSC, MPSC does not impose a fixed attempt cap on most Group B and Group C recruitments, provided you remain within the upper age limit for your category. Always verify the specific advertisement for State Services updates.',
  },
  {
    q: 'Can out-of-state candidates claim OBC, SC, or EWS age relaxation in MPSC?',
    a: 'No. Category age relaxations (up to 43 years) and reservation quotas are strictly restricted to candidates holding a valid Maharashtra State Domicile Certificate. Non-domicile candidates compete under the Open (General) 38-year ceiling.',
  },
  {
    q: 'Are final-year degree students eligible to apply for MPSC Prelims?',
    a: 'Yes. Candidates appearing for their final semester/year examination can apply for the Preliminary exam, provided they acquire their provisional degree or final marksheet on or before the Mains application deadline.',
  },
];

export default function EligibilitySeoGuide() {
  return (
    <section
      aria-labelledby="seo-guide-heading"
      className="mt-14 border-t border-slate-200 pt-12 space-y-10"
    >
      {/* Section Header */}
      <div className="max-w-3xl">
        <h2 id="seo-guide-heading" className="text-2xl font-extrabold tracking-tight text-ink">
          MPSC Age Limit, Relaxation Rules &amp; Qualification Criteria
        </h2>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          The Maharashtra Public Service Commission enforces distinct minimum and maximum age boundaries across Gazette and Non-Gazette cadres. Review the official post-wise benchmarks below before submitting your profile on the MPSC portal.
        </p>
      </div>

      {/* Responsive Post-Wise Age Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-card shadow-sm">
        <div className="border-b border-slate-200 bg-surface/60 px-6 py-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-ink">
            Official Post-Wise Age Limits (General vs Reserved)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-surface/30 text-xs font-bold uppercase text-muted">
                <th className="px-6 py-3.5">Exam / Cadre</th>
                <th className="px-6 py-3.5">Min Age</th>
                <th className="px-6 py-3.5">Open (General)</th>
                <th className="px-6 py-3.5">SC / ST / OBC / EWS</th>
                <th className="px-6 py-3.5">PwD (Divyang)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-medium">
              {AGE_TABLE.map((row) => (
                <tr key={row.cadre} className="hover:bg-surface/40 transition-colors">
                  <td className="px-6 py-3.5 font-bold text-ink">{row.cadre}</td>
                  <td className="px-6 py-3.5 text-muted">{row.min}</td>
                  <td className="px-6 py-3.5 text-ink">{row.open}</td>
                  <td className="px-6 py-3.5 text-brand font-bold">{row.reserved}</td>
                  <td className="px-6 py-3.5 text-muted">{row.pwd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2-Column Key Rules Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <Award className="h-5 w-5 text-brand" />
            <h3 className="text-base font-bold text-ink">Special Parallel Relaxations</h3>
          </div>
          <ul className="space-y-3 text-xs text-muted leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Meritorious Sportspersons:</strong> Up to 43 years across Group A, B, and C services (up to 36 years for uniformed Police Sub-Inspector posts).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Ex-Servicemen:</strong> Length of military service plus 3 years, or up to age 45 for non-uniformed cadres and 36 years for PSI.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Orphans &amp; Divyang (PwD):</strong> Candidates with at least 40% benchmark disability receive upper age relaxation up to 45 years for eligible non-field posts.
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <ShieldAlert className="h-5 w-5 text-brand" />
            <h3 className="text-base font-bold text-ink">Mandatory Certificate Checklist</h3>
          </div>
          <ul className="space-y-3 text-xs text-muted leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Non-Creamy Layer (NCL):</strong> Mandatory for OBC, SBC, VJ-A, NT-B, NT-C, and NT-D candidates. Must be valid for the current financial year as specified in the notification.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Maharashtra Domicile:</strong> Required to claim any horizontal or vertical reservation, including Women&apos;s 30% quota and EWS 10% quota.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">GCC / Typing Certificate:</strong> Group C Clerk-Typist and Tax Assistant posts strictly require official government commercial certificates (30 WPM Marathi / 40 WPM English).
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Collapsible Frequently Asked Questions */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <HelpCircle className="h-5 w-5 text-brand" />
          <h3 className="text-lg font-extrabold text-ink">Frequently Asked Questions</h3>
        </div>
        
        <div className="grid grid-cols-1 gap-3">
          {FAQS.map((item, idx) => (
            <details
              key={idx}
              className="group rounded-2xl border border-slate-200 bg-card p-5 transition-all open:border-brand/40 open:shadow-sm"
            >
              <summary className="flex cursor-pointer items-center justify-between font-bold text-ink text-sm outline-none select-none">
                <span>{item.q}</span>
                <ChevronDown className="h-4 w-4 text-muted transition-transform duration-200 group-open:rotate-180 shrink-0 ml-2" />
              </summary>
              <p className="mt-3 text-xs text-muted leading-relaxed border-t border-slate-100 pt-3">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}