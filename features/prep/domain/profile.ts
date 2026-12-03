export const TARGET_EXAM_OPTIONS = [
  { value: "combined_group_c", label: "Combined Group C" },
  { value: "combined_group_b", label: "Combined Group B" },
  { value: "rajyaseva", label: "Rajyaseva" },
  { value: "technical_services", label: "Technical Services" },
  { value: "forest_services", label: "Forest Services" },
] as const;

export type TargetExamValue = (typeof TARGET_EXAM_OPTIONS)[number]["value"];

export const ATTEMPT_YEAR_OPTIONS = [2026, 2027, 2028] as const;

export const PREP_STAGE_OPTIONS = [
  { value: "beginner", label: "Beginner (Just Started)" },
  { value: "self_study_revision", label: "Self-Study / Revision" },
  { value: "mains_repeat", label: "Mains / Repeat Aspirant" },
  { value: "working_professional", label: "Working Professional" },
] as const;

export type PrepStageValue = (typeof PREP_STAGE_OPTIONS)[number]["value"];

export const MAHARASHTRA_DISTRICTS = [
  "Ahilyanagar (Ahmednagar)",
  "Akola",
  "Amravati",
  "Beed",
  "Bhandara",
  "Buldhana",
  "Chandrapur",
  "Chhatrapati Sambhajinagar",
  "Dharashiv (Osmanabad)",
  "Dhule",
  "Gadchiroli",
  "Gondia",
  "Hingoli",
  "Jalgaon",
  "Jalna",
  "Kolhapur",
  "Latur",
  "Mumbai City",
  "Mumbai Suburban",
  "Nagpur",
  "Nanded",
  "Nandurbar",
  "Nashik",
  "Palghar",
  "Parbhani",
  "Pune",
  "Raigad",
  "Ratnagiri",
  "Sangli",
  "Satara",
  "Sindhudurg",
  "Solapur",
  "Thane",
  "Wardha",
  "Washim",
  "Yavatmal",
  "Outside Maharashtra",
] as const;

export const AVATAR_PRESETS = [
  { key: "saffron", label: "Saffron", bgClass: "bg-amber-500 text-white" },
  { key: "navy", label: "Navy", bgClass: "bg-slate-900 text-white" },
  { key: "emerald", label: "Emerald", bgClass: "bg-emerald-600 text-white" },
  { key: "indigo", label: "Indigo", bgClass: "bg-indigo-600 text-white" },
  { key: "rose", label: "Crimson", bgClass: "bg-rose-600 text-white" },
] as const;

export const PROFILE_CATEGORY_OPTIONS = [
  "Open / General",
  "OBC",
  "EWS",
  "SEBC",
  "SC",
  "ST",
  "VJNT / NT",
  "SBC",
] as const;

export interface ProfileCompletionInput {
  fullName?: string | null;
  targetExams?: readonly string[] | null;
  attemptYear?: number | null;
  prepStage?: string | null;
  whatsappNumber?: string | null;
}

export interface ProfileCompletionResult {
  percent: number;
  missingFields: string[];
}

export function computeProfileCompletion(
  profile: ProfileCompletionInput
): ProfileCompletionResult {
  let percent = 0;
  const missingFields: string[] = [];

  if (typeof profile.fullName === "string" && profile.fullName.trim().length > 0) {
    percent += 30;
  } else {
    missingFields.push("full_name");
  }

  if (Array.isArray(profile.targetExams) && profile.targetExams.length >= 1) {
    percent += 30;
  } else {
    missingFields.push("target_exams");
  }

  if (typeof profile.attemptYear === "number" && Number.isFinite(profile.attemptYear)) {
    percent += 10;
  } else {
    missingFields.push("attempt_year");
  }

  if (typeof profile.prepStage === "string" && profile.prepStage.trim().length > 0) {
    percent += 10;
  } else {
    missingFields.push("prep_stage");
  }

  if (
    typeof profile.whatsappNumber === "string" &&
    profile.whatsappNumber.trim().length > 0
  ) {
    percent += 20;
  } else {
    missingFields.push("whatsapp_number");
  }

  return { percent, missingFields };
}

export function getInitials(
  displayName?: string | null,
  email?: string | null
): string {
  const source = displayName?.trim() || email?.trim() || "M";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2 && displayName?.trim()) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function normalizeIndianWhatsAppInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianWhatsApp(digits: string): boolean {
  return /^\d{10}$/.test(digits);
}

export interface SupabaseUserMetadataInput {
  email?: string | null;
  created_at?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
  identities?: Array<{
    provider?: string | null;
    identity_data?: Record<string, unknown> | null;
  }> | null;
}

export interface ExtractedOAuthProfileMetadata {
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  provider: "google" | "email";
  memberSince: string | null;
}

function pickNonEmptyString(...values: unknown[]): string | null {
  for (const val of values) {
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed.length > 0) return trimmed;
    }
  }
  return null;
}

function sanitizeAvatarUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function formatMemberSince(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function extractGoogleProfileMetadata(
  user: SupabaseUserMetadataInput | null | undefined
): ExtractedOAuthProfileMetadata {
  if (!user) {
    return {
      email: null,
      fullName: null,
      avatarUrl: null,
      provider: "email",
      memberSince: null,
    };
  }

  const identityData = user.identities?.[0]?.identity_data ?? null;
  const fullName = pickNonEmptyString(
    user.user_metadata?.full_name,
    user.user_metadata?.name,
    identityData?.full_name,
    identityData?.name
  );
  const avatarUrl = sanitizeAvatarUrl(
    pickNonEmptyString(
      user.user_metadata?.avatar_url,
      user.user_metadata?.picture,
      identityData?.avatar_url,
      identityData?.picture
    )
  );
  const email = pickNonEmptyString(user.email);

  const isGoogle =
    user.app_metadata?.provider === "google" ||
    Boolean(user.identities?.some((id) => id.provider === "google"));

  return {
    email,
    fullName,
    avatarUrl,
    provider: isGoogle ? "google" : "email",
    memberSince: formatMemberSince(user.created_at),
  };
}
