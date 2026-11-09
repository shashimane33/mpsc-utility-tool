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
    <div>
      <label htmlFor={props.id} className="block text-xs font-semibold text-ink">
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
        onKeyDown={(e) => { if (e.key === 'Enter') props.onEnter(); }}
        className="mt-1 w-full rounded-lg border border-slate-200 bg-card px-2.5 py-1.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60"
      />
    </div>
  );
}