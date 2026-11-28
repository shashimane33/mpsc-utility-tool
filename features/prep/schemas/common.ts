import type {
  PrepApiFailure,
  PrepApiSuccess,
  PrepErrorCode,
  PrepLanguage,
} from "@/features/prep/types";

export function ok<T>(data: T): PrepApiSuccess<T> {
  return { ok: true, data };
}

export function fail(
  code: PrepErrorCode,
  message: string,
  details?: Record<string, unknown>
): PrepApiFailure {
  return {
    ok: false,
    error: details ? { code, message, details } : { code, message },
  };
}

export function parsePrepLanguage(
  value: unknown,
  fallback: PrepLanguage = "mr"
): PrepLanguage {
  if (value === "mr" || value === "en") {
    return value;
  }
  return fallback;
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}