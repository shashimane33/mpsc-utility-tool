"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { CheckCircle2 } from "lucide-react";
import type {
  FeedbackCategory,
  FeedbackIssueType,
  OpenFeedbackOptions,
} from "@/features/feedback/types";
import { FeedbackModal } from "./FeedbackModal";

interface FeedbackContextValue {
  openFeedback: (options?: OpenFeedbackOptions) => void;
}

const NOOP_CONTEXT: FeedbackContextValue = {
  openFeedback: () => {},
};

const FeedbackContext = createContext<FeedbackContextValue>(NOOP_CONTEXT);

export function useFeedback(): FeedbackContextValue {
  return useContext(FeedbackContext);
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [initialCategory, setInitialCategory] =
    useState<FeedbackCategory>("general");
  const [questionId, setQuestionId] = useState<string | null>(null);
  const [issueType, setIssueType] = useState<FeedbackIssueType | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const openFeedback = useCallback((options?: OpenFeedbackOptions) => {
    const hasQuestionId =
      options?.questionId !== undefined &&
      options?.questionId !== null &&
      String(options.questionId).trim().length > 0;

    setQuestionId(hasQuestionId ? String(options?.questionId).trim() : null);
    setIssueType(options?.issueType ?? null);
    setInitialCategory(
      options?.category ?? (hasQuestionId ? "question_error" : "general")
    );
    setModalOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setModalOpen(false);
  }, []);

  const handleSuccess = useCallback(() => {
    setModalOpen(false);
    setToastVisible(true);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  }, []);

  return (
    <FeedbackContext.Provider value={{ openFeedback }}>
      {children}

      {modalOpen && (
        <FeedbackModal
          key={`${initialCategory}:${questionId ?? ""}:${issueType ?? ""}`}
          initialCategory={initialCategory}
          questionId={questionId}
          issueType={issueType}
          onClose={handleClose}
          onSuccess={handleSuccess}
        />
      )}

      {toastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
        >
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Thanks..! Your feedback logged.</span>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
