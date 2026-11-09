import React from 'react';

interface WordRendererProps {
  targetWord: string;
  typedWord?: string;
  isActive: boolean;
}

export default function WordRenderer({ targetWord, typedWord, isActive }: WordRendererProps) {
  if (!isActive) {
    let cls = 'text-slate-300';
    if (typedWord !== undefined) {
      cls = typedWord === targetWord ? 'text-ink font-bold' : 'text-red-600 bg-red-100 rounded border border-red-200/50';
    }
    return (
      <div className={`inline-block mr-3 sm:mr-4 mb-3 sm:mb-4 tracking-wide ${cls}`}>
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
    <div className="inline-block mr-3 sm:mr-4 mb-3 sm:mb-4 tracking-wide bg-brand/5 border border-brand/20 rounded px-1 -mx-1">
      <span className="text-ink font-bold">{correctPart}</span>
      {wrongPart.length > 0 && (
        <span className="text-red-700 bg-red-100 rounded-sm font-bold">{wrongPart}</span>
      )}
      <span
        className="inline-block w-[2px] h-[1em] bg-brand animate-pulse align-middle -mx-[1px]"
        style={{ marginBottom: '2px' }}
      />
      <span className="text-slate-400 font-medium">{remainingPart}</span>
    </div>
  );
}