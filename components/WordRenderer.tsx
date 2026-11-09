"use client";

import React, { memo } from 'react';

export interface WordRendererProps {
    targetWord: string;
    typedWord?: string;
    isActive: boolean;
}

const WordRenderer = memo(
    ({ targetWord, typedWord, isActive }: WordRendererProps) => {
        let stateClasses = 'text-slate-600';

        if (isActive) {
            // Currently typing this word
            const isCurrentlyWrong =
                typedWord && !targetWord.startsWith(typedWord);
            stateClasses = isCurrentlyWrong
                ? 'bg-red-50 text-red-700 ring-1 ring-red-400 font-bold'
                : 'bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500/40 font-bold';
        } else if (typedWord !== undefined) {
            // Word is completed
            stateClasses =
                typedWord === targetWord
                    ? 'text-emerald-700 bg-emerald-50/70'
                    : 'text-red-600 bg-red-50 underline decoration-red-400';
        }

        return (
            <span
                className={`inline-block px-1.5 py-0.5 mr-1.5 mb-1.5 rounded-md transition-colors duration-75 ${stateClasses}`}
            >
                {targetWord}
            </span>
        );
    },
    (prevProps, nextProps) => {
        // Only re-render this specific word span if its active status or typed string changed
        return (
            prevProps.isActive === nextProps.isActive &&
            prevProps.typedWord === nextProps.typedWord &&
            prevProps.targetWord === nextProps.targetWord
        );
    }
);

WordRenderer.displayName = 'WordRenderer';

export default WordRenderer;