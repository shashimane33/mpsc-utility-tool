import { queryFirst, type D1DatabaseLike } from "@/lib/cloudflare/d1";
import {
  AVATAR_PRESETS,
  TARGET_EXAM_OPTIONS,
  computeProfileCompletion,
} from "@/features/prep/domain/profile";

export interface PrepUserProfileRecord {
  userId: string;
  fullName: string | null;
  targetExams: string[];
  attemptYear: number | null;
  category: string | null;
  age: number | null;
  phone: string | null;
  avatarKey: string | null;
  completionPercent: number;
  missingFields: string[];
  updatedAt: string | null;
}

export interface UpsertPrepUserProfileInput {
  fullName?: unknown;
  targetExams?: unknown;
  attemptYear?: unknown;
  category?: unknown;
  age?: unknown;
  phone?: unknown;
  avatarKey?: unknown;
}

export class PrepProfileValidationError extends Error {}

interface RawProfileRow {
  user_id: string;
  full_name: string | null;
  target_exams_json: string;
  attempt_year: number | null;
  category: string | null;
  age: number | null;
  phone: string | null;
  avatar_key: string | null;
  updated_at: string | null;
}

const ALLOWED_EXAMS = new Set<string>(TARGET_EXAM_OPTIONS.map((o) => o.value));
const ALLOWED_AVATARS = new Set<string>(AVATAR_PRESETS.map((a) => a.key));

function parseTargetExamsJson(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is string =>
        typeof item === "string" && ALLOWED_EXAMS.has(item)
    );
  } catch {
    return [];
  }
}

function mapRowToProfile(
  userId: string,
  row: RawProfileRow | null
): PrepUserProfileRecord {
  const targetExams = row ? parseTargetExamsJson(row.target_exams_json) : [];
  const base = {
    fullName: row?.full_name ?? null,
    targetExams,
    attemptYear: row?.attempt_year ?? null,
    category: row?.category ?? null,
    age: row?.age ?? null,
    phone: row?.phone ?? null,
  };
  const { percent, missingFields } = computeProfileCompletion(base);
  return {
    userId,
    ...base,
    avatarKey: row?.avatar_key ?? null,
    completionPercent: percent,
    missingFields,
    updatedAt: row?.updated_at ?? null,
  };
}

function cleanOptionalText(
  value: unknown,
  fieldLabel: string,
  maxLen: number
): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") {
    throw new PrepProfileValidationError(`${fieldLabel} must be a string.`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLen) {
    throw new PrepProfileValidationError(
      `${fieldLabel} must be at most ${maxLen} characters.`
    );
  }
  return trimmed;
}

function cleanOptionalInt(
  value: unknown,
  fieldLabel: string,
  min: number,
  max: number
): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new PrepProfileValidationError(
      `${fieldLabel} must be an integer between ${min} and ${max}.`
    );
  }
  return num;
}

export async function getUserProfile(
  db: D1DatabaseLike,
  userId: string
): Promise<PrepUserProfileRecord> {
  const row = await queryFirst<RawProfileRow>(
    db,
    `SELECT user_id, full_name, target_exams_json, attempt_year, category, age, phone, avatar_key, updated_at
     FROM prep_user_profiles
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );
  return mapRowToProfile(userId, row);
}

export async function upsertUserProfile(
  db: D1DatabaseLike,
  userId: string,
  input: UpsertPrepUserProfileInput
): Promise<PrepUserProfileRecord> {
  const fullName = cleanOptionalText(input.fullName, "Full name", 100);
  const category = cleanOptionalText(input.category, "Category", 40);
  const phone = cleanOptionalText(input.phone, "Phone", 20);
  const attemptYear = cleanOptionalInt(
    input.attemptYear,
    "Attempt year",
    2024,
    2035
  );
  const age = cleanOptionalInt(input.age, "Age", 15, 65);

  let avatarKey = cleanOptionalText(input.avatarKey, "Avatar", 32);
  if (avatarKey !== null && !ALLOWED_AVATARS.has(avatarKey)) {
    avatarKey = null;
  }

  const targetExams: string[] = [];
  if (input.targetExams !== undefined && input.targetExams !== null) {
    if (!Array.isArray(input.targetExams)) {
      throw new PrepProfileValidationError("targetExams must be an array.");
    }
    const seen = new Set<string>();
    for (const item of input.targetExams) {
      if (typeof item !== "string" || !ALLOWED_EXAMS.has(item)) {
        throw new PrepProfileValidationError(`Invalid target exam: ${String(item)}`);
      }
      if (!seen.has(item)) {
        seen.add(item);
        targetExams.push(item);
      }
    }
  }

  await db
    .prepare(
      `INSERT INTO prep_user_profiles (
        user_id, full_name, target_exams_json, attempt_year, category, age, phone, avatar_key, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        full_name = excluded.full_name,
        target_exams_json = excluded.target_exams_json,
        attempt_year = excluded.attempt_year,
        category = excluded.category,
        age = excluded.age,
        phone = excluded.phone,
        avatar_key = excluded.avatar_key,
        updated_at = datetime('now')`
    )
    .bind(
      userId,
      fullName,
      JSON.stringify(targetExams),
      attemptYear,
      category,
      age,
      phone,
      avatarKey
    )
    .run();

  return getUserProfile(db, userId);
}
