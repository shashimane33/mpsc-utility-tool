import React from 'react';
import Link from 'next/link';
import { Keyboard, Crop, ArrowUpRight, ShieldCheck } from 'lucide-react';

interface AdSpaceProps {
  type?: 'bottom' | 'sidebar';
}

export function AdSpace({ type = 'bottom' }: AdSpaceProps) {
  if (type === 'sidebar') {
    return (
      <div className="w-72 rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50 to-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand">
            MPSC.ai Pro Utility
          </span>
          <ShieldCheck className="h-4 w-4 text-slate-400" />
        </div>
        <h3 className="text-sm font-extrabold text-ink leading-snug">
          Preparing for Group C Clerk-Typist or Tax Assistant?
        </h3>
        <p className="mt-1.5 text-xs text-muted leading-relaxed">
          Practice on our strict Remington Unicode Marathi typing engine with real-time 7% error disqualification tracking.
        </p>
        <Link
          href="/typing-simulator"
          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-ink/90"
        >
          <Keyboard className="h-3.5 w-3.5" />
          Launch Typing Test
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl border border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-orange-50/40 p-3.5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <Crop className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">
                Form Filling Utility
              </span>
              <span className="text-[10px] text-muted">• mpsconline.gov.in standard</span>
            </div>
            <p className="text-xs font-bold text-ink mt-0.5">
              Need a 20–50 KB photo or 10–20 KB signature? Resize in 1 click without losing DPI.
            </p>
          </div>
        </div>

        <Link
          href="/photo-resizer"
          className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-ink shadow-2xs transition-colors hover:border-brand hover:text-brand"
        >
          Open Resizer
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}