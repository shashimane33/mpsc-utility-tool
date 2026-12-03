import { queryFirst, type D1DatabaseLike } from "@/lib/cloudflare/d1";
import {
  AVATAR_PRESETS,
  PREP_STAGE_OPTIONS,
  TARGET_EXAM_OPTIONS,
  computeProfileCompletion,
  isValidIndianWhatsApp,
  normalizeIndianWhatsAppInput,
} from "@/features/prep/domain/profile";

export interface PrepUserProfileRecord {
  userId: string;
  email: string | null;
  fullName: string | null;
  targetExams: string[];
  attemptYear: number | null;
  prepStage: string | null;
  district: string | null;
  category: string | null;
  age: number | null;
  phone: string | null;
  whatsappNumber: string | null;
  whatsappOptIn: boolean;
  avatarKey: string | null;
  onboardingCompleted: boolean;
  completionPercent: number;
  missingFields: string[];
  deletedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UpsertPrepUserProfileInput {
  email?: unknown;
  fullName?: unknown;
  targetExams?: unknown;
  attemptYear?: unknown;
  prepStage?: unknown;
  district?: unknown;
  category?: unknown;
  age?: unknown;
  phone?: unknown;
  whatsappNumber?: unknown;
  whatsappOptIn?: unknown;
  avatarKey?: unknown;
  onboardingCompleted?: unknown;
}

export interface ProfileAuthSeed {
  email?: string | null;
  fullName?: string | null;
}

export class PrepProfileValidationError extends Error {}

interface RawProfileRow {
  user_id: string;
  email: string | null;
  full_name: string | null;
  target_exams_json: string;
  attempt_year: number | null;
  prep_stage: string | null;
  district: string | null;
  category: string | null;
  age: number | null;
  phone: string | null;
  whatsapp_number: string | null;
  whatsapp_opt_in: number | null;
  avatar_key: string | null;
  onboarding_completed: number | null;
  deleted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

const ALLOWED_EXAMS = new Set<string>(TARGET_EXAM_OPTIONS.map((o) => o.value));
const ALLOWED_AVATARS = new Set<string>(AVATAR_PRESETS.map((a) => a.key));
const ALLOWED_PREP_STAGES = new Set<string>(
  PREP_STAGE_OPTIONS.map((s) => s.value)
);

const PROFILE_SELECT_SQL = `SELECT user_id, email, full_name, target_exams_json, attempt_year, prep_stage, district,
  category, age, phone, whatsapp_number, whatsapp_opt_in, avatar_key, onboarding_completed, deleted_at, created_at, updated_at
  FROM prep_user_profiles
  WHERE user_id = ?
  LIMIT 1`;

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
  row: RawProfileRow | null,
  fallbackSeed?: ProfileAuthSeed
): PrepUserProfileRecord {
  const targetExams = row ? parseTargetExamsJson(row.target_exams_json) : [];
  const fullName =
    row?.full_name ??
    (fallbackSeed?.fullName?.trim() ? fallbackSeed.fullName.trim() : null);
  const email =
    row?.email ??
    (fallbackSeed?.email?.trim() ? fallbackSeed.email.trim() : null);
  const whatsappNumber = row?.whatsapp_number ?? null;
  const prepStage = row?.prep_stage ?? null;
  const attemptYear = row?.attempt_year ?? null;

  const { percent, missingFields } = computeProfileCompletion({
    fullName,
    targetExams,
    attemptYear,
    prepStage,
    whatsappNumber,
  });

  return {
    userId,
    email,
    fullName,
    targetExams,
    attemptYear,
    prepStage,
    district: row?.district ?? null,
    category: row?.category ?? null,
    age: row?.age ?? null,
    phone: row?.phone ?? null,
    whatsappNumber,
    whatsappOptIn: row?.whatsapp_opt_in === 1,
    avatarKey: row?.avatar_key ?? null,
    onboardingCompleted: row?.onboarding_completed === 1,
    completionPercent: percent,
    missingFields,
    deletedAt: row?.deleted_at ?? null,
    createdAt: row?.created_at ?? null,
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

function cleanOptionalBoolean(
  value: unknown,
  fieldLabel: string
): boolean {
  if (typeof value === "boolean") return value;
  if (value === 0 || value === "0") return false;
  if (value === 1 || value === "1") return true;
  throw new PrepProfileValidationError(`${fieldLabel} must be a boolean.`);
}

function cleanOptionalWhatsApp(value: unknown): string | null {
  const raw = cleanOptionalText(value, "WhatsApp number", 24);
  if (!raw) return null;
  const normalized = normalizeIndianWhatsAppInput(raw);
  if (!isValidIndianWhatsApp(normalized)) {
    throw new PrepProfileValidationError(
      "WhatsApp number must be a valid 10-digit mobile number."
    );
  }
  return normalized;
}

export async function seedUserProfileFromAuth(
  db: D1DatabaseLike,
  userId: string,
  seed: ProfileAuthSeed
): Promise<void> {
  const cleanEmail = cleanOptionalText(seed.email ?? null, "Email", 160);
  const cleanName = cleanOptionalText(seed.fullName ?? null, "Full name", 100);

  await db
    .prepare(
      `INSERT OR IGNORE INTO prep_user_profiles (user_id, email, full_name)
       VALUES (?, ?, ?)`
    )
    .bind(userId, cleanEmail, cleanName)
    .run();

  if (cleanEmail !== null || cleanName !== null) {
    await db
      .prepare(
        `UPDATE prep_user_profiles
         SET email = COALESCE(email, ?),
             full_name = COALESCE(full_name, ?)
         WHERE user_id = ?
           AND deleted_at IS NULL
           AND (email IS NULL OR full_name IS NULL)`
      )
      .bind(cleanEmail, cleanName, userId)
      .run();
  }
}

export async function getUserProfile(
  db: D1DatabaseLike,
  userId: string,
  fallbackSeed?: ProfileAuthSeed
): Promise<PrepUserProfileRecord> {
  let row = await queryFirst<RawProfileRow>(db, PROFILE_SELECT_SQL, [userId]);

  if (!row && (fallbackSeed?.email || fallbackSeed?.fullName)) {
    await seedUserProfileFromAuth(db, userId, fallbackSeed);
    row = await queryFirst<RawProfileRow>(db, PROFILE_SELECT_SQL, [userId]);
  }

  return mapRowToProfile(userId, row, fallbackSeed);
}

export async function upsertUserProfile(
  db: D1DatabaseLike,
  userId: string,
  input: UpsertPrepUserProfileInput
): Promise<PrepUserProfileRecord> {
  const existing = await queryFirst<RawProfileRow>(db, PROFILE_SELECT_SQL, [
    userId,
  ]);

  if (existing?.deleted_at) {
    throw new PrepProfileValidationError("This profile has been deactivated.");
  }

  const email =
    input.email !== undefined
      ? cleanOptionalText(input.email, "Email", 160)
      : (existing?.email ?? null);

  const fullName =
    input.fullName !== undefined
      ? cleanOptionalText(input.fullName, "Full name", 100)
      : (existing?.full_name ?? null);

  const category =
    input.category !== undefined
      ? cleanOptionalText(input.category, "Category", 40)
      : (existing?.category ?? null);

  const phone =
    input.phone !== undefined
      ? cleanOptionalText(input.phone, "Phone", 20)
      : (existing?.phone ?? null);

  const whatsappNumber =
    input.whatsappNumber !== undefined
      ? cleanOptionalWhatsApp(input.whatsappNumber)
      : (existing?.whatsapp_number ?? null);

  const whatsappOptIn =
    input.whatsappOptIn !== undefined
      ? cleanOptionalBoolean(input.whatsappOptIn, "WhatsApp opt-in")
      : existing?.whatsapp_opt_in === 1;

  const attemptYear =
    input.attemptYear !== undefined
      ? cleanOptionalInt(input.attemptYear, "Attempt year", 2024, 2035)
      : (existing?.attempt_year ?? null);

  const age =
    input.age !== undefined
      ? cleanOptionalInt(input.age, "Age", 15, 65)
      : (existing?.age ?? null);

  let prepStage = existing?.prep_stage ?? null;
  if (input.prepStage !== undefined) {
    const candidate = cleanOptionalText(input.prepStage, "Preparation stage", 50);
    if (candidate !== null && !ALLOWED_PREP_STAGES.has(candidate)) {
      throw new PrepProfileValidationError(
        `Invalid preparation stage: ${candidate}`
      );
    }
    prepStage = candidate;
  }

  const district =
    input.district !== undefined
      ? cleanOptionalText(input.district, "Home district", 60)
      : (existing?.district ?? null);

  let avatarKey = existing?.avatar_key ?? null;
  if (input.avatarKey !== undefined) {
    avatarKey = cleanOptionalText(input.avatarKey, "Avatar", 32);
    if (avatarKey !== null && !ALLOWED_AVATARS.has(avatarKey)) {
      avatarKey = null;
    }
  }

  const onboardingCompleted =
    input.onboardingCompleted !== undefined
      ? cleanOptionalBoolean(
          input.onboardingCompleted,
          "Onboarding completed"
        )
      : existing?.onboarding_completed === 1;

  let targetExams: string[];
  if (input.targetExams === undefined) {
    targetExams = existing
      ? parseTargetExamsJson(existing.target_exams_json)
      : [];
  } else if (input.targetExams === null) {
    targetExams = [];
  } else {
    if (!Array.isArray(input.targetExams)) {
      throw new PrepProfileValidationError("targetExams must be an array.");
    }
    const seen = new Set<string>();
    targetExams = [];
    for (const item of input.targetExams) {
      if (typeof item !== "string" || !ALLOWED_EXAMS.has(item)) {
        throw new PrepProfileValidationError(
          `Invalid target exam: ${String(item)}`
        );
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
        user_id, email, full_name, target_exams_json, attempt_year, prep_stage, district,
        category, age, phone, whatsapp_number, whatsapp_opt_in, avatar_key, onboarding_completed, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        email = COALESCE(excluded.email, prep_user_profiles.email),
        full_name = excluded.full_name,
        target_exams_json = excluded.target_exams_json,
        attempt_year = excluded.attempt_year,
        prep_stage = excluded.prep_stage,
        district = excluded.district,
        category = excluded.category,
        age = excluded.age,
        phone = excluded.phone,
        whatsapp_number = excluded.whatsapp_number,
        whatsapp_opt_in = excluded.whatsapp_opt_in,
        avatar_key = excluded.avatar_key,
        onboarding_completed = excluded.onboarding_completed,
        updated_at = datetime('now')`
    )
    .bind(
      userId,
      email,
      fullName,
      JSON.stringify(targetExams),
      attemptYear,
      prepStage,
      district,
      category,
      age,
      phone,
      whatsappNumber,
      whatsappOptIn ? 1 : 0,
      avatarKey,
      onboardingCompleted ? 1 : 0
    )
    .run();

  return getUserProfile(db, userId);
}
