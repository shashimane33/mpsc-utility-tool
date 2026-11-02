import React from 'react';

interface WordRendererProps {
    targetWord: string;
    typedWord?: string;
    isActive: boolean;
}

export default function WordRenderer({ targetWord, typedWord, isActive }: WordRendererProps) {
    if (!isActive) {
        let cls = 'text-muted/40';
        if (typedWord !== undefined) {
            cls = typedWord === targetWord ? 'text-ink' : 'text-red-500 bg-red-500/10 rounded-sm';
        }
        return (
            <div className={`inline-block mr-3 mb-3 text-2xl tracking-wide ${cls}`}>
                {targetWord}
            </div>
        );
    }

    const typed = (typedWord || '').replace(/\uE000/g, 'ि');

    let matchLen = 0;
    for (let i = 0; i < typed.length; i++) {
        if (typed[i] === targetWord[i]) matchLen++;
        else break;
    }

    const correctPart = targetWord.slice(0, matchLen);
    const wrongPart = typed.slice(matchLen);
    const remainingPart = targetWord.slice(typed.length);

    return (
        <div className="inline-block mr-3 mb-3 text-2xl tracking-wide">
            <span className="text-ink">{correctPart}</span>
            {wrongPart.length > 0 && (
                <span className="text-red-500 bg-red-500/10 rounded-sm">{wrongPart}</span>
            )}
            <span
                className="inline-block w-[2px] h-[1.1em] bg-brand animate-pulse align-middle -mx-[1px]"
                style={{ marginBottom: '2px' }}
            />
            <span className="text-muted/40">{remainingPart}</span>
        </div>
    );
}