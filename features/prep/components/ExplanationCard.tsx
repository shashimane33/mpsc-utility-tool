"use client";

import React, { Fragment, useEffect, useState } from "react";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import { useFeedback } from "@/components/feedback/FeedbackContext";

export interface ExplanationCardProps {
  questionId: string | number;
  explanationMar?: string | null;
  explanationEn?: string | null;
  explanationImageUrl?: string | null;
  explanationImageAlt?: string | null;
  language: AttemptLanguage;
  defaultExpanded: boolean;
}

type ParsedBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

const BULLET_LINE_RE = /^-\s+(.*)$/;
const ORDERED_LINE_RE = /^\d+\.\s+(.*)$/;
const NOTE_PREFIX_RE = /^(?:Note:|टीप:)/;
const BOLD_SEGMENT_RE = /(\*\*[^*\n]+?\*\*)/g;

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(BOLD_SEGMENT_RE);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function parseBlockLines(block: string): ParsedBlock[] {
  const lines = block
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const segments: ParsedBlock[] = [];
  let paragraphLines: string[] = [];
  let ulItems: string[] = [];
  let olItems: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      segments.push({ type: "p", text: paragraphLines.join(" ") });
      paragraphLines = [];
    }
  };
  const flushUl = () => {
    if (ulItems.length > 0) {
      segments.push({ type: "ul", items: ulItems });
      ulItems = [];
    }
  };
  const flushOl = () => {
    if (olItems.length > 0) {
      segments.push({ type: "ol", items: olItems });
      olItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const bulletMatch = BULLET_LINE_RE.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      flushOl();
      ulItems.push(bulletMatch[1]);
      continue;
    }

    const orderedMatch = ORDERED_LINE_RE.exec(trimmed);
    if (orderedMatch) {
      flushParagraph();
      flushUl();
      olItems.push(orderedMatch[1]);
      continue;
    }

    flushUl();
    flushOl();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushUl();
  flushOl();

  return segments;
}

function parseExplanationContent(rawText: string): {
  blocks: ParsedBlock[];
  noteText: string | null;
} {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return { blocks: [], noteText: null };
  }

  const rawBlocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  let noteText: string | null = null;
  if (
    rawBlocks.length > 0 &&
    NOTE_PREFIX_RE.test(rawBlocks[rawBlocks.length - 1]!)
  ) {
    noteText = rawBlocks.pop()!;
  }

  const blocks: ParsedBlock[] = [];
  for (const block of rawBlocks) {
    blocks.push(...parseBlockLines(block));
  }

  return { blocks, noteText };
}

export function ExplanationCard({
  questionId,
  explanationMar,
  explanationEn,
  explanationImageUrl,
  explanationImageAlt,
  language,
  defaultExpanded,
}: ExplanationCardProps) {
  const { openFeedback } = useFeedback();
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
  const [trackedQuestionId, setTrackedQuestionId] = useState(questionId);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (trackedQuestionId !== questionId) {
    setTrackedQuestionId(questionId);
    setExpanded(defaultExpanded);
    setLightboxOpen(false);
  }

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen]);

  const cleanMar = explanationMar?.trim() || "";
  const cleanEn = explanationEn?.trim() || "";
  if (!cleanMar && !cleanEn) {
    return null;
  }

  const isMarathiActive =
    language === "mr" ? Boolean(cleanMar) : !cleanEn && Boolean(cleanMar);
  const activeText = isMarathiActive ? cleanMar : cleanEn;
  const { blocks, noteText } = parseExplanationContent(activeText);

  const headerLabel = language === "mr" ? "स्पष्टीकरण" : "Explanation";
  const viewToggleLabel =
    language === "mr" ? "स्पष्टीकरण पहा ▾" : "View Explanation ▾";
  const hideToggleLabel = language === "mr" ? "लपवा ▴" : "Hide ▴";
  const reportLabel =
    language === "mr"
      ? "स्पष्टीकरणात त्रुटी कळवा"
      : "Report explanation error";

  const cleanImageUrl = explanationImageUrl?.trim() || "";
  const imageAlt = explanationImageAlt?.trim() || "Question diagram";

  if (!expanded) {
    return (
      <div
        data-testid="explanation-card"
        className="mt-3 rounded-lg border border-slate-200 border-l-4 border-l-slate-400 bg-slate-50"
      >
        <button
          type="button"
          aria-expanded="false"
          onClick={() => setExpanded(true)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100/70 hover:text-slate-900"
        >
          <span>{viewToggleLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <section
      data-testid="explanation-card"
      aria-label={headerLabel}
      className="mt-3 rounded-lg border border-slate-200 border-l-4 border-l-slate-400 bg-slate-50 p-4"
    >
      {/* Header + Collapse Toggle */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
        <span className="text-xs font-bold tracking-wide text-slate-700">
          {headerLabel}
        </span>
        <button
          type="button"
          aria-expanded="true"
          onClick={() => setExpanded(false)}
          className="cursor-pointer rounded-md px-2 py-0.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800"
        >
          {hideToggleLabel}
        </button>
      </div>

      {/* Parsed CommonMark Body */}
      <div
        className={`mt-2.5 space-y-2.5 text-[15px] leading-7 text-slate-800 ${
          isMarathiActive ? "font-devanagari" : ""
        }`}
      >
        {blocks.map((block, idx) => {
          if (block.type === "ul") {
            return (
              <ul
                key={idx}
                className="list-disc space-y-1.5 pl-5 marker:text-slate-500"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInlineBold(item)}</li>
                ))}
              </ul>
            );
          }

          if (block.type === "ol") {
            return (
              <ol
                key={idx}
                className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-slate-600"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInlineBold(item)}</li>
                ))}
              </ol>
            );
          }

          return <p key={idx}>{renderInlineBold(block.text)}</p>;
        })}
      </div>

      {/* Diagram Image (Optional) */}
      {cleanImageUrl && (
        <figure className="mt-3 rounded-md border border-slate-200 bg-white p-2">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Zoom explanation diagram"
            className="block w-full cursor-zoom-in overflow-hidden rounded-sm text-center focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cleanImageUrl}
              alt={imageAlt}
              loading="lazy"
              className="mx-auto max-h-72 w-auto max-w-full object-contain"
            />
          </button>
          <figcaption className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] font-medium text-slate-500">
            <span>Visual Diagram • mpsc.ai</span>
            <span>Tap to zoom</span>
          </figcaption>
        </figure>
      )}

      {/* Key Dispute / Textbook Note Callout */}
      {noteText && (
        <div
          role="note"
          data-testid="explanation-dispute-note"
          className={`mt-3 rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs leading-relaxed text-amber-950 sm:text-sm ${
            isMarathiActive ? "font-devanagari" : ""
          }`}
        >
          {renderInlineBold(noteText)}
        </div>
      )}

      {/* Inline Report Explanation Error Footer */}
      <div className="mt-3 flex justify-end border-t border-slate-200/70 pt-2">
        <button
          type="button"
          onClick={() =>
            openFeedback({
              category: "question_error",
              questionId,
              issueType: "explanation",
            })
          }
          className="cursor-pointer text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-600"
        >
          {reportLabel}
        </button>
      </div>

      {/* Full-Screen Zoom Lightbox Modal */}
      {lightboxOpen && cleanImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Explanation diagram zoom view"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl sm:p-5"
          >
            <div className="mb-2 flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
              <span className="text-xs font-semibold text-slate-600">
                Visual Diagram • mpsc.ai
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close diagram zoom"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-base font-bold text-slate-700 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <div className="overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cleanImageUrl}
                alt={imageAlt}
                className="mx-auto h-auto min-w-[280px] max-w-full object-contain sm:max-h-[78vh]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
