const EXAM_GROUP_LABELS: Record<string, { en: string; mr: string }> = {
  group_c: { en: "Combined Group C", mr: "संयुक्त गट क" },
  group_b: { en: "Combined Group B", mr: "संयुक्त गट ब" },
  rajyaseva: { en: "Rajyaseva (State Services)", mr: "राज्यसेवा" },
};

const STAGE_LABELS: Record<string, { en: string; mr: string }> = {
  prelims: { en: "Prelims", mr: "पूर्व परीक्षा" },
  mains: { en: "Mains", mr: "मुख्य परीक्षा" },
};

/** Converts DB code ('group_c') to URL segment ('group-c'). */
export function toUrlSegment(dbCode: string): string {
  return dbCode.trim().toLowerCase().replace(/_/g, "-");
}

/** Converts URL segment ('group-c') back to DB code ('group_c'). */
export function toDbCode(urlSegment: string): string {
  return urlSegment.trim().toLowerCase().replace(/-/g, "_");
}

function fallbackLabel(code: string): string {
  return code
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function getExamGroupLabel(examCode: string): { en: string; mr: string } {
  const normalized = toDbCode(examCode);
  return EXAM_GROUP_LABELS[normalized] ?? {
    en: fallbackLabel(normalized),
    mr: fallbackLabel(normalized),
  };
}

export function getStageLabel(stage: string): { en: string; mr: string } {
  const normalized = toDbCode(stage);
  return STAGE_LABELS[normalized] ?? {
    en: fallbackLabel(normalized),
    mr: fallbackLabel(normalized),
  };
}

export function buildGroupStagePath(examCode: string, stage: string): string {
  return `/prep/${toUrlSegment(examCode)}/${toUrlSegment(stage)}`;
}

export function buildPaperPath(
  examCode: string,
  stage: string,
  examYear: number,
  slug: string
): string {
  return `${buildGroupStagePath(examCode, stage)}/${examYear}/${encodeURIComponent(slug)}`;
}