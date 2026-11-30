export const TARGET_EXAM_OPTIONS = [
  { value: "combined_group_c", label: "Combined Group C" },
  { value: "combined_group_b", label: "Combined Group B" },
  { value: "rajyaseva", label: "Rajyaseva" },
  { value: "technical_services", label: "Technical Services" },
  { value: "forest_services", label: "Forest Services" },
] as const;

export type TargetExamValue = (typeof TARGET_EXAM_OPTIONS)[number]["value"];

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
  category?: string | null;
  age?: number | null;
  phone?: string | null;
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
    percent += 15;
  } else {
    missingFields.push("attempt_year");
  }

  if (typeof profile.category === "string" && profile.category.trim().length > 0) {
    percent += 10;
  } else {
    missingFields.push("category");
  }

  if (typeof profile.age === "number" && Number.isFinite(profile.age)) {
    percent += 10;
  } else {
    missingFields.push("age");
  }

  if (typeof profile.phone === "string" && profile.phone.trim().length > 0) {
    percent += 5;
  } else {
    missingFields.push("phone");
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
