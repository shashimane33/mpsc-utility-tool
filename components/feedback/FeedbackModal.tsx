"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FEEDBACK_MESSAGE_MIN_LENGTH,
  type FeedbackCategory,
  type FeedbackIssueType,
} from "@/features/feedback/types";

interface FeedbackModalProps {
  initialCategory: FeedbackCategory;
  questionId: string | null;
  issueType?: FeedbackIssueType | null;
  onClose: () => void;
  onSuccess: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: FeedbackCategory; label: string }> = [
  { value: "general", label: "General" },
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature Request" },
  { value: "question_error", label: "Question Error" },
];

export function FeedbackModal({
  initialCategory,
  questionId,
  issueType = null,
  onClose,
  onSuccess,
}: FeedbackModalProps) {
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      textareaRef.current?.focus();
    }, 10);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  const trimmedLength = message.trim().length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (trimmedLength < FEEDBACK_MESSAGE_MIN_LENGTH) {
      setErrorMsg(
        `Please enter at least ${FEEDBACK_MESSAGE_MIN_LENGTH} characters.`
      );
      textareaRef.current?.focus();
      return;
    }

    if (trimmedLength > FEEDBACK_MESSAGE_MAX_LENGTH) {
      setErrorMsg(
        `Please keep your feedback within ${FEEDBACK_MESSAGE_MAX_LENGTH} characters.`
      );
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);

    const pageUrl =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/";

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: message.trim(),
          page_url: pageUrl,
          question_id: questionId,
          ...(issueType ? { issue_type: issueType } : {}),
          website,
        }),
      });

      if (!res.ok) {
        let serverMessage = "Could not submit feedback. Please try again.";
        try {
          const data = (await res.json()) as {
            error?: { message?: string };
          };
          if (data?.error?.message) {
            serverMessage = data.error.message;
          }
        } catch {
          // Ignore JSON parse error
        }
        setErrorMsg(serverMessage);
        return;
      }

      onSuccess();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="feedback-modal-title"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              {issueType === "explanation"
                ? "Report Explanation Error"
                : questionId
                  ? "Report Question Issue"
                  : "Share Feedback"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {issueType === "explanation"
                ? "Flag an error in this question's explanation."
                : "Quick note - goes straight to the MPSC.ai team."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close feedback modal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Honeypot field for bot filtering */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="feedback-website">Website</label>
            <input
              id="feedback-website"
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          {/* Category Pills */}
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Category
            </span>
            <div
              role="radiogroup"
              aria-label="Feedback category"
              className="mt-2 flex flex-wrap gap-2"
            >
              {CATEGORY_OPTIONS.map((option) => {
                const selected = category === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={submitting}
                    onClick={() => setCategory(option.value)}
                    className={`min-h-[36px] cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none disabled:opacity-60 ${
                      selected
                        ? "border-orange-500 bg-orange-50 text-orange-700"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Message Box */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="feedback-message"
                className="block text-xs font-semibold text-slate-700"
              >
                Message
              </label>
              <span
                className={`text-[11px] font-medium tabular-nums ${
                  trimmedLength > FEEDBACK_MESSAGE_MAX_LENGTH
                    ? "text-rose-600"
                    : "text-slate-400"
                }`}
              >
                {message.length}/{FEEDBACK_MESSAGE_MAX_LENGTH}
              </span>
            </div>
            <textarea
              ref={textareaRef}
              id="feedback-message"
              name="message"
              rows={4}
              maxLength={FEEDBACK_MESSAGE_MAX_LENGTH}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              disabled={submitting}
              placeholder={
                issueType === "explanation"
                  ? "What is wrong or unclear in this explanation?"
                  : "What's broken or what would help your prep?"
              }
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF6B00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20 disabled:opacity-60"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] cursor-pointer rounded-xl bg-[#FF6B00] px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#e56000] active:scale-95 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
