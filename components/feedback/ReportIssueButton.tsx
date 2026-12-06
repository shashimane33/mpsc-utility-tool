"use client";

import { useFeedback } from "./FeedbackContext";

interface ReportIssueButtonProps {
  questionId: string | number;
}

export function ReportIssueButton({ questionId }: ReportIssueButtonProps) {
  const { openFeedback } = useFeedback();

  return (
    <div className="mt-3 flex justify-end">
      <button
        type="button"
        onClick={() =>
          openFeedback({
            category: "question_error",
            questionId,
          })
        }
        className="cursor-pointer text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-600"
      >
        Report issue
      </button>
    </div>
  );
}
