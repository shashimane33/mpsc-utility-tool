export type FeedbackCategory = "bug" | "feature" | "question_error" | "general";
export type FeedbackIssueType = "question" | "explanation";

export const FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  "bug",
  "feature",
  "question_error",
  "general",
] as const;

export const FEEDBACK_ISSUE_TYPES: readonly FeedbackIssueType[] = [
  "question",
  "explanation",
] as const;

export const FEEDBACK_MESSAGE_MIN_LENGTH = 5;
export const FEEDBACK_MESSAGE_MAX_LENGTH = 500;
export const FEEDBACK_RATE_LIMIT_MAX = 3;
export const FEEDBACK_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

export interface OpenFeedbackOptions {
  category?: FeedbackCategory;
  questionId?: string | number | null;
  issueType?: FeedbackIssueType;
}

export interface FeedbackSubmitPayload {
  category: FeedbackCategory;
  message: string;
  page_url: string;
  question_id: string | null;
  issue_type?: FeedbackIssueType;
  website?: string;
}
