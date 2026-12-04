import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import {
  AllocationValidationError,
  computeWaterFillAllocation,
  type WaterFillAllocationResult,
} from "@/features/prep/domain/customPracticeAllocator";

export const CUSTOM_COUNT_PRESETS = [10, 20, 30, 50] as const;

export interface CustomPracticeCellBase {
  examCode: string;
  stage: string;
  examYear: number;
  subject: string;
  eligibleCount: number;
  unseenCount?: number | null;
}

export interface CustomPracticeSubjectStat {
  subject: string;
  eligibleCount: number;
  unseenCount: number | null;
}

export interface CustomPracticeInitialFilters {
  groupKey?: string;
  years?: number[];
  subjects?: string[];
  count?: number;
  language?: AttemptLanguage;
}

export interface CustomPracticeDerivedState<TCell extends CustomPracticeCellBase> {
  selectedGroup: { examCode: string; stage: string } | null;
  groupCells: TCell[];
  availableYears: number[];
  activeYears: number[];
  yearFilteredCells: TCell[];
  subjectStats: CustomPracticeSubjectStat[];
  activeSubjects: string[];
  effectiveSubjectStats: CustomPracticeSubjectStat[];
  totalEligible: number;
  totalUnseen: number | null;
  parsedRequestedCount: number;
  allocationPreview:
    | { ok: true; reason: null; data: WaterFillAllocationResult }
    | { ok: false; reason: string | null; data: null };
  countValidationError: string | null;
}

export function parseGroupKey(
  groupKey: string
): { examCode: string; stage: string } | null {
  if (!groupKey || groupKey === "all") return null;
  const [examCode, stage] = groupKey.split("::");
  if (!examCode || !stage) return null;
  return { examCode, stage };
}

export function computeCustomPracticeDerived<
  TCell extends CustomPracticeCellBase,
>(params: {
  cells: TCell[];
  selectedGroupKey: string;
  selectedYears: number[];
  selectedSubjects: string[];
  requestedCountInput: string;
  maxQuestionsPerSession: number;
}): CustomPracticeDerivedState<TCell> {
  const {
    cells,
    selectedGroupKey,
    selectedYears,
    selectedSubjects,
    requestedCountInput,
    maxQuestionsPerSession,
  } = params;

  const selectedGroup = parseGroupKey(selectedGroupKey);

  const groupCells = selectedGroup
    ? cells.filter(
        (c) =>
          c.examCode === selectedGroup.examCode &&
          c.stage === selectedGroup.stage
      )
    : cells;

  const availableYears = Array.from(
    new Set(groupCells.map((c) => c.examYear))
  ).sort((a, b) => b - a);

  const activeYears = selectedYears.filter((y) => availableYears.includes(y));

  const yearFilteredCells =
    activeYears.length === 0
      ? groupCells
      : groupCells.filter((c) => activeYears.includes(c.examYear));

  const subjectMap = new Map<string, CustomPracticeSubjectStat>();
  for (const cell of yearFilteredCells) {
    const existing = subjectMap.get(cell.subject);
    const cellUnseen =
      typeof cell.unseenCount === "number" ? cell.unseenCount : null;

    if (!existing) {
      subjectMap.set(cell.subject, {
        subject: cell.subject,
        eligibleCount: cell.eligibleCount,
        unseenCount: cellUnseen,
      });
    } else {
      existing.eligibleCount += cell.eligibleCount;
      existing.unseenCount =
        existing.unseenCount !== null && cellUnseen !== null
          ? existing.unseenCount + cellUnseen
          : null;
    }
  }

  const subjectStats = Array.from(subjectMap.values()).sort((a, b) =>
    a.subject.localeCompare(b.subject)
  );

  const activeSubjects = selectedSubjects.filter((s) =>
    subjectStats.some((st) => st.subject === s)
  );

  const effectiveSubjectStats =
    activeSubjects.length === 0
      ? subjectStats
      : subjectStats.filter((st) => activeSubjects.includes(st.subject));

  const totalEligible = effectiveSubjectStats.reduce(
    (sum, item) => sum + item.eligibleCount,
    0
  );

  const totalUnseen = effectiveSubjectStats.every(
    (item) => item.unseenCount !== null
  )
    ? effectiveSubjectStats.reduce(
        (sum, item) => sum + (item.unseenCount ?? 0),
        0
      )
    : null;

  const trimmedInput = requestedCountInput.trim();
  const parsedRequestedCount =
    trimmedInput.length > 0 && Number.isInteger(Number(trimmedInput))
      ? Number(trimmedInput)
      : NaN;

  let allocationPreview: CustomPracticeDerivedState<TCell>["allocationPreview"];
  if (
    !Number.isInteger(parsedRequestedCount) ||
    parsedRequestedCount < 1 ||
    parsedRequestedCount > maxQuestionsPerSession ||
    totalEligible === 0
  ) {
    allocationPreview = { ok: false, reason: null, data: null };
  } else {
    try {
      const data = computeWaterFillAllocation(
        effectiveSubjectStats.map((s) => ({
          subject: s.subject,
          available: s.eligibleCount,
        })),
        parsedRequestedCount
      );
      allocationPreview = { ok: true, reason: null, data };
    } catch (err) {
      if (err instanceof AllocationValidationError) {
        allocationPreview = { ok: false, reason: err.message, data: null };
      } else {
        allocationPreview = {
          ok: false,
          reason: "Unable to calculate question allocation.",
          data: null,
        };
      }
    }
  }

  let countValidationError: string | null = null;
  if (totalEligible === 0) {
    countValidationError =
      "No eligible published questions match the current filters.";
  } else if (
    !Number.isInteger(parsedRequestedCount) ||
    parsedRequestedCount < 1
  ) {
    countValidationError = "Enter a whole number of at least 1 question.";
  } else if (parsedRequestedCount > maxQuestionsPerSession) {
    countValidationError = `Maximum ${maxQuestionsPerSession} questions allowed per custom session.`;
  } else if (parsedRequestedCount > totalEligible) {
    countValidationError = `Requested ${parsedRequestedCount} questions, but only ${totalEligible} eligible questions are available for these filters.`;
  }

  return {
    selectedGroup,
    groupCells,
    availableYears,
    activeYears,
    yearFilteredCells,
    subjectStats,
    activeSubjects,
    effectiveSubjectStats,
    totalEligible,
    totalUnseen,
    parsedRequestedCount,
    allocationPreview,
    countValidationError,
  };
}

export function buildCustomPracticeHref(params: {
  groupKey: string;
  years: number[];
  subjects: string[];
  count: number;
  language: AttemptLanguage;
}): string {
  const search = new URLSearchParams();
  const group = parseGroupKey(params.groupKey);
  if (group) {
    search.set("examCode", group.examCode);
    search.set("stage", group.stage);
  }
  if (params.years.length > 0) {
    const sortedYears = [...params.years].sort((a, b) => b - a);
    search.set("years", sortedYears.join(","));
  }
  if (params.subjects.length > 0) {
    search.set("subjects", params.subjects.join(","));
  }
  if (Number.isInteger(params.count) && params.count > 0) {
    search.set("count", String(params.count));
  }
  search.set("lang", params.language);

  const qs = search.toString();
  return qs ? `/prep/custom-practice?${qs}` : "/prep/custom-practice";
}

function toStringList(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const rawList = Array.isArray(value) ? value : [value];
  return rawList
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function firstParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
}

export interface CustomPracticeRouteSearchParams {
  examCode?: string | string[];
  stage?: string | string[];
  years?: string | string[];
  subjects?: string | string[];
  subject?: string | string[];
  count?: string | string[];
  lang?: string | string[];
}

export function parseCustomPracticeSearchParams(
  params: CustomPracticeRouteSearchParams,
  maxQuestionsPerSession: number
): CustomPracticeInitialFilters {
  const examCode = firstParam(params.examCode);
  const stage = firstParam(params.stage);
  const groupKey = examCode && stage ? `${examCode}::${stage}` : undefined;

  const years = Array.from(
    new Set(
      toStringList(params.years)
        .map((y) => Number.parseInt(y, 10))
        .filter((y) => Number.isInteger(y) && y >= 1900 && y <= 2100)
    )
  );

  const explicitSubjects = toStringList(params.subjects);
  const legacySubjects = toStringList(params.subject);
  const subjects = Array.from(
    new Set(explicitSubjects.length > 0 ? explicitSubjects : legacySubjects)
  );

  const rawCount = firstParam(params.count);
  const parsedCount = rawCount ? Number.parseInt(rawCount, 10) : NaN;
  const count =
    Number.isInteger(parsedCount) &&
    parsedCount >= 1 &&
    parsedCount <= maxQuestionsPerSession
      ? parsedCount
      : undefined;

  const rawLang = firstParam(params.lang);
  const language: AttemptLanguage | undefined =
    rawLang === "en" ? "en" : rawLang === "mr" ? "mr" : undefined;

  return {
    groupKey,
    years: years.length > 0 ? years : undefined,
    subjects: subjects.length > 0 ? subjects : undefined,
    count,
    language,
  };
}

export function buildCustomPracticeQueryString(
  params: CustomPracticeRouteSearchParams
): string {
  const search = new URLSearchParams();
  for (const key of [
    "examCode",
    "stage",
    "years",
    "subjects",
    "subject",
    "count",
    "lang",
  ] as const) {
    const val = firstParam(params[key]);
    if (val) {
      search.set(key, val);
    }
  }
  return search.toString();
}
