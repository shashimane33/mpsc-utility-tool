import React from 'react';

interface MetricProps {
  label: string;
  value: string | number;
  danger?: boolean;
}

export default function TypingMetric({ label, value, danger = false }: MetricProps) {
  return (
    <div className="flex flex-col items-start leading-tight">
      <span className="text-[10px] font-extrabold text-muted uppercase tracking-wider mb-0.5">{label}</span>
      <span className={`font-mono text-xl sm:text-2xl font-black tabular-nums tracking-tight ${danger ? 'text-red-600' : 'text-ink'}`}>
        {value}
      </span>
    </div>
  );
}