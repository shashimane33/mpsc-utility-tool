import React from 'react';

export default function NumberField(props: {
  id: string;
  label: string;
  value: string;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onEnter: () => void;
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={props.id}
        className="block text-[11px] font-extrabold uppercase tracking-wider text-muted truncate"
      >
        {props.label}
      </label>
      <input
        id={props.id}
        type="number"
        inputMode="numeric"
        min={props.min}
        max={props.max}
        step={1}
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') props.onEnter();
        }}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-surface px-3 py-2 text-xs sm:text-sm font-bold text-ink focus:border-ink focus:bg-card focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60"
      />
    </div>
  );
}