"use client";

import type { ParsedQuestionLang } from "@/features/prep/domain/questionParser";

interface QuestionBodyProps {
  content: ParsedQuestionLang;
  hasImage: boolean;
  imageUrl: string | null;
  imageDescription: string | null;
  questionNumber: number;
  stemClassName?: string;
}

/**
 * Shared rich-question body renderer used by AttemptRunner (QuestionCard),
 * AttemptResultView, BookmarksView, MistakeNotebookView, and Guest Sample.
 * Renders optional preamble callout, question stem, responsive 2-column
 * match_pairs table, and optional diagram image cleanly above the options.
 */
export function QuestionBody({
  content,
  hasImage,
  imageUrl,
  imageDescription,
  questionNumber,
  stemClassName = "mt-4 whitespace-pre-line text-base leading-relaxed font-medium text-slate-900 sm:text-[17px]",
}: QuestionBodyProps) {
  const matchPairs = content.matchPairs ?? [];

  return (
    <>
      {content.preamble && (
        <div
          data-testid="question-preamble"
          className="mt-4 whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm leading-relaxed text-slate-700"
        >
          {content.preamble}
        </div>
      )}

      <div className={stemClassName}>
        {content.question || "Question text unavailable."}
      </div>

      {matchPairs.length > 0 && (
        <div
          data-testid="question-match-pairs"
          className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/50"
        >
          <table className="w-full table-fixed border-collapse text-left text-xs text-slate-800 sm:text-sm">
            <tbody className="divide-y divide-slate-200">
              {matchPairs.map((pair, idx) => (
                <tr key={`${pair.leftLabel}-${pair.rightLabel}-${idx}`}>
                  <td className="w-1/2 break-words border-r border-slate-200 px-3 py-2 align-top">
                    {pair.leftLabel && (
                      <span className="mr-1.5 font-bold text-slate-900">
                        {pair.leftLabel}.
                      </span>
                    )}
                    <span>{pair.leftText}</span>
                  </td>
                  <td className="w-1/2 break-words px-3 py-2 align-top">
                    {pair.rightLabel && (
                      <span className="mr-1.5 font-bold text-slate-900">
                        {pair.rightLabel}.
                      </span>
                    )}
                    <span>{pair.rightText}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasImage && imageUrl && (
        <figure className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={imageDescription ?? `Diagram for question ${questionNumber}`}
            className="mx-auto max-h-80 w-auto max-w-full rounded-lg object-contain"
          />
        </figure>
      )}
    </>
  );
}
