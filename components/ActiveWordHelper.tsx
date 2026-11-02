// components/ActiveWordHelper.tsx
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
    <div className="mb-4 p-4 bg-secondary/30 border border-border rounded-xl flex items-center justify-between animate-in fade-in">
      <div className="flex items-center space-x-3">
        <span className="text-sm font-medium text-muted-foreground">Target Word:</span>
        <span className="text-2xl font-bold text-foreground">{activeWord}</span>
      </div>
      
      <div className="flex items-center space-x-2">
        <span className="text-sm font-medium text-muted-foreground mr-2">Type:</span>
        <div className="flex flex-wrap gap-2">
          {keystrokes.map((key, index) => (
            <kbd 
              key={index} 
              className="px-3 py-1.5 bg-background border border-border rounded-md shadow-sm font-mono text-primary font-bold text-lg min-w-[2rem] text-center"
            >
              {key}
            </kbd>
          ))}
        </div>
      </div>
    </div>
  );
}