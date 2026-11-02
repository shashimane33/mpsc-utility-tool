'use client';
import { getRemingtonKeystrokes } from '@/utils/remingtonMapper';

interface ActiveWordHelperProps {
  activeWord: string;
  language: string;
}

export default function ActiveWordHelper({ activeWord, language }: ActiveWordHelperProps) {
  if (language !== 'mr' || !activeWord) return null;

  const keystrokes = getRemingtonKeystrokes(activeWord);

  return (
    <div className="mb-6 flex items-center justify-center gap-3 text-sm animate-in fade-in">
      <span className="text-muted-foreground font-medium">Target:</span>
      <span className="text-xl font-bold text-foreground">{activeWord}</span>
      
      <span className="text-muted-foreground font-medium ml-4">Type:</span>
      <div className="flex flex-wrap gap-1.5">
        {keystrokes.map((key, index) => (
          <kbd 
            key={index} 
            className="px-2 py-0.5 bg-secondary text-secondary-foreground rounded border border-border font-mono font-medium shadow-sm"
          >
            {key}
          </kbd>
        ))}
      </div>
    </div>
  );
}