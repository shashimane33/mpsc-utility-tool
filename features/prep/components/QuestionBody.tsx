"use client";

import { useState, type ClipboardEvent } from "react";
import type { ParsedQuestionLang } from "@/features/prep/domain/questionParser";

export const QUESTION_NO_SELECT_CLASS = "select-none";

export function preventQuestionCopy(event: ClipboardEvent<HTMLElement>) {
  event.preventDefault();
}

interface DiagramImageProps {
  imageUrl: string;
  alt: string;
}

function DiagramImage({ imageUrl, alt }: DiagramImageProps) {
  const [retryCount, setRetryCount] = useState(0);
  const [failed, setFailed] = useState(false);

  const src =
    retryCount > 0
      ? `${imageUrl}${imageUrl.includes("?") ? "&" : "?"}retry=${retryCount}`
      : imageUrl;

  return (
    <figure className="mt-4 flex min-h-[160px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 sm:min-h-[200px]">
      {failed ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <p className="text-xs font-medium text-slate-600">
            Diagram could not load on this connection.
          </p>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setRetryCount((c) => c + 1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-100"
          >
            Tap to retry image
          </button>
        </div>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="mx-auto max-h-80 w-auto max-w-full rounded-lg object-contain"
        />
      )}
    </figure>
  );
}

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
  const matchColumnHeaders = content.matchColumnHeaders ?? [];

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
          {matchColumnHeaders.length > 0 && (
            <div
              data-testid="question-match-headers"
              className="grid grid-cols-2 border-b border-slate-200 bg-slate-100/80 text-xs text-slate-900 sm:text-sm"
            >
              <div className="break-words border-r border-slate-200 px-3 py-2 font-semibold">
                {matchColumnHeaders.map((header, idx) => (
                  <div
                    key={idx}
                    className={
                      idx > 0
                        ? "mt-0.5 text-[11px] font-medium text-slate-600 sm:text-xs"
                        : undefined
                    }
                  >
                    {header.left}
                  </div>
                ))}
              </div>
              <div className="break-words px-3 py-2 font-semibold">
                {matchColumnHeaders.map((header, idx) => (
                  <div
                    key={idx}
                    className={
                      idx > 0
                        ? "mt-0.5 text-[11px] font-medium text-slate-600 sm:text-xs"
                        : undefined
                    }
                  >
                    {header.right}
                  </div>
                ))}
              </div>
            </div>
          )}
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
        <DiagramImage
          key={imageUrl}
          imageUrl={imageUrl}
          alt={imageDescription ?? `Diagram for question ${questionNumber}`}
        />
      )}
    </>
  );
}
