import { queryFirst, type D1DatabaseLike } from "@/lib/cloudflare/d1";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_ISSUE_TYPES,
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FEEDBACK_MESSAGE_MIN_LENGTH,
  FEEDBACK_RATE_LIMIT_MAX,
  FEEDBACK_RATE_LIMIT_WINDOW_MS,
  type FeedbackCategory,
  type FeedbackIssueType,
} from "./types";

const EXPLANATION_ERROR_PREFIX = "[Explanation Error] ";

export interface ValidatedFeedbackInput {
  category: FeedbackCategory;
  message: string;
  pageUrl: string;
  questionId: string | null;
  issueType: FeedbackIssueType | null;
  isHoneypotTriggered: boolean;
}

export class FeedbackValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FeedbackValidationError";
  }
}

export function isValidFeedbackCategory(value: unknown): value is FeedbackCategory {
  return (
    typeof value === "string" &&
    (FEEDBACK_CATEGORIES as readonly string[]).includes(value)
  );
}

export function normalizePageUrl(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (!trimmed) return "/";
  if (trimmed.startsWith("/")) {
    return trimmed.slice(0, 500);
  }
  try {
    const parsed = new URL(trimmed);
    return `${parsed.pathname}${parsed.search}`.slice(0, 500) || "/";
  } catch {
    return `/${trimmed}`.slice(0, 500);
  }
}

export function validateFeedbackPayload(raw: unknown): ValidatedFeedbackInput {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new FeedbackValidationError("Invalid request payload.");
  }

  const record = raw as Record<string, unknown>;
  const honeypot = typeof record.website === "string" ? record.website.trim() : "";
  if (honeypot.length > 0) {
    return {
      category: "general",
      message: "",
      pageUrl: "/",
      questionId: null,
      issueType: null,
      isHoneypotTriggered: true,
    };
  }

  const rawIssueType = record.issue_type ?? record.issueType;
  let issueType: FeedbackIssueType | null = null;
  if (rawIssueType !== undefined && rawIssueType !== null && rawIssueType !== "") {
    if (
      typeof rawIssueType !== "string" ||
      !(FEEDBACK_ISSUE_TYPES as readonly string[]).includes(rawIssueType)
    ) {
      throw new FeedbackValidationError(
        "issue_type must be one of: question, explanation."
      );
    }
    issueType = rawIssueType as FeedbackIssueType;
  }

  // Accept 'explanation' as an alias for schema-compatible 'question_error' + issueType 'explanation'
  let category = record.category;
  if (category === "explanation") {
    category = "question_error";
    issueType = "explanation";
  }

  if (!isValidFeedbackCategory(category)) {
    throw new FeedbackValidationError(
      "Category must be one of: bug, feature, question_error, general."
    );
  }

  if (typeof record.message !== "string") {
    throw new FeedbackValidationError("Message is required.");
  }

  const trimmedMessage = record.message.trim();
  if (trimmedMessage.length < FEEDBACK_MESSAGE_MIN_LENGTH) {
    throw new FeedbackValidationError(
      `Message must be at least ${FEEDBACK_MESSAGE_MIN_LENGTH} characters.`
    );
  }
  if (trimmedMessage.length > FEEDBACK_MESSAGE_MAX_LENGTH) {
    throw new FeedbackValidationError(
      `Message must not exceed ${FEEDBACK_MESSAGE_MAX_LENGTH} characters.`
    );
  }

  const rawQuestionId = record.question_id ?? record.questionId;
  let questionId: string | null = null;
  if (typeof rawQuestionId === "number" && Number.isFinite(rawQuestionId)) {
    questionId = String(rawQuestionId);
  } else if (typeof rawQuestionId === "string" && rawQuestionId.trim().length > 0) {
    questionId = rawQuestionId.trim().slice(0, 128);
  }

  const pageUrl = normalizePageUrl(record.page_url ?? record.pageUrl);
  const storedMessage =
    category === "question_error" &&
    issueType === "explanation" &&
    !trimmedMessage.startsWith(EXPLANATION_ERROR_PREFIX)
      ? `${EXPLANATION_ERROR_PREFIX}${trimmedMessage}`.slice(
          0,
          FEEDBACK_MESSAGE_MAX_LENGTH
        )
      : trimmedMessage;

  return {
    category,
    message: storedMessage,
    pageUrl,
    questionId,
    issueType,
    isHoneypotTriggered: false,
  };
}

export function resolveClientIp(headers: Headers): string {
  const cfIp = headers.get("CF-Connecting-IP")?.trim();
  if (cfIp) return cfIp;

  const xff = headers.get("X-Forwarded-For")?.trim();
  if (xff) {
    const firstIp = xff.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  return "unknown";
}

export async function resolveFeedbackUsername(
  db: D1DatabaseLike,
  user: { id: string; fullName?: string | null; email?: string | null } | null
): Promise<{ userId: string | null; username: string }> {
  if (!user) {
    return { userId: null, username: "unknown" };
  }

  let profileFullName: string | null = null;
  try {
    const row = await queryFirst<{ full_name: string | null }>(
      db,
      `SELECT full_name
       FROM prep_user_profiles
       WHERE user_id = ? AND deleted_at IS NULL
       LIMIT 1`,
      [user.id]
    );
    profileFullName = row?.full_name?.trim() || null;
  } catch {
    // Graceful fallback if profile lookup is unavailable
  }

  const metadataName = user.fullName?.trim() || null;
  const emailPrefix =
    user.email && user.email.includes("@")
      ? user.email.split("@")[0]?.trim() || null
      : null;

  return {
    userId: user.id,
    username: profileFullName || metadataName || emailPrefix || "unknown",
  };
}

export async function countRecentFeedbackByIp(
  db: D1DatabaseLike,
  ipAddress: string,
  nowMs = Date.now()
): Promise<number> {
  const cutoffIso = new Date(nowMs - FEEDBACK_RATE_LIMIT_WINDOW_MS).toISOString();
  const row = await queryFirst<{ count: number }>(
    db,
    `SELECT COUNT(*) AS count
     FROM feedback
     WHERE ip_address = ? AND created_at >= ?`,
    [ipAddress, cutoffIso]
  );
  return Number(row?.count ?? 0);
}

export async function isFeedbackIpRateLimited(
  db: D1DatabaseLike,
  ipAddress: string,
  nowMs = Date.now()
): Promise<boolean> {
  const count = await countRecentFeedbackByIp(db, ipAddress, nowMs);
  return count >= FEEDBACK_RATE_LIMIT_MAX;
}

export async function insertFeedbackRecord(
  db: D1DatabaseLike,
  input: {
    category: FeedbackCategory;
    message: string;
    pageUrl: string;
    questionId: string | null;
    userId: string | null;
    username: string;
    ipAddress: string;
    createdAt?: string;
  }
): Promise<void> {
  const createdAt = input.createdAt ?? new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO feedback (
        category,
        message,
        page_url,
        question_id,
        user_id,
        username,
        ip_address,
        status,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
    )
    .bind(
      input.category,
      input.message,
      input.pageUrl,
      input.questionId,
      input.userId,
      input.username,
      input.ipAddress,
      createdAt
    )
    .run();
}
