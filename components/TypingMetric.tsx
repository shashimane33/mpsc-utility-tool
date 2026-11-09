import React from 'react';

interface MetricProps {
    label: string;
    value: string | number;
    danger?: boolean;
}

export default function TypingMetric({ label, value, danger = false }: MetricProps) {
    return (
        <div className="flex flex-col items-start leading-tight">
            <span className="text-xs text-muted uppercase tracking-wider">{label}</span>
            <span className={`font-mono text-2xl font-bold tabular-nums ${danger ? 'text-red-600' : 'text-ink'}`}>
                {value}
            </span>
        </div>
    );
}