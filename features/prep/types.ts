export type PrepLanguage = "mr" | "en";

export type PrepAttemptKind = "official_paper" | "custom_practice" | "guest_sample";

export type PrepAttemptMode = "exam" | "practice";

export type PrepAttemptStatus = "in_progress" | "paused" | "submitted" | "auto_submitted";

export type PrepPublicationStatus = "draft" | "published" | "archived";

export type PrepAccessTier = "free" | "premium";

export type PrepErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT_ACTIVE_ATTEMPT"
  | "ATTEMPT_CLOSED"
  | "FEATURE_LOCKED"
  | "INTERNAL_ERROR";

export interface PrepApiError {
  code: PrepErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface PrepApiSuccess<T> {
  ok: true;
  data: T;
}

export interface PrepApiFailure {
  ok: false;
  error: PrepApiError;
}

export type PrepApiResult<T> = PrepApiSuccess<T> | PrepApiFailure;