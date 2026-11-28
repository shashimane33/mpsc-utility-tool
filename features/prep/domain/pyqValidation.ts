export interface PyqQuestionRow {
  id: string;
  exam_id: string;
  q_no: number;
  subject: string;
  has_image: number;
  image_url: string | null;
  marathi_json: string;
  english_json: string;
  correct_option: number | null;
  is_canceled: number;
}

export interface ValidationIssue {
  examId: string;
  questionId: string;
  qNo: number;
  field: string;
  message: string;
}

interface ParsedLangPayload {
  question?: unknown;
  options?: unknown;
}

function parseLangJson(
  raw: string,
  field: "marathi_json" | "english_json",
  row: PyqQuestionRow,
  issues: ValidationIssue[]
): { optionCount: number | null } {
  let parsed: ParsedLangPayload;
  try {
    parsed = JSON.parse(raw) as ParsedLangPayload;
  } catch {
    issues.push({
      examId: row.exam_id,
      questionId: row.id,
      qNo: row.q_no,
      field,
      message: "Invalid JSON syntax.",
    });
    return { optionCount: null };
  }

  if (typeof parsed.question !== "string" || parsed.question.trim().length === 0) {
    issues.push({
      examId: row.exam_id,
      questionId: row.id,
      qNo: row.q_no,
      field,
      message: "Missing or empty 'question' text.",
    });
  }

  if (!Array.isArray(parsed.options) || parsed.options.length === 0) {
    issues.push({
      examId: row.exam_id,
      questionId: row.id,
      qNo: row.q_no,
      field,
      message: "Missing or empty 'options' array.",
    });
    return { optionCount: null };
  }

  // Image-based MCQ represented as options: [null] -> 4 selectable choices (A-D)
  if (parsed.options.length === 1 && parsed.options[0] === null) {
    return { optionCount: 4 };
  }

  const hasInvalidOption = parsed.options.some(
    (opt) => typeof opt !== "string" || opt.trim().length === 0
  );
  if (hasInvalidOption) {
    issues.push({
      examId: row.exam_id,
      questionId: row.id,
      qNo: row.q_no,
      field,
      message: "Text options array contains empty or non-string entries.",
    });
  }

  return { optionCount: parsed.options.length };
}

export function validatePyqQuestion(
  row: PyqQuestionRow,
  assetExists?: (imageUrl: string) => boolean
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const mr = parseLangJson(row.marathi_json, "marathi_json", row, issues);
  const en = parseLangJson(row.english_json, "english_json", row, issues);

  if (mr.optionCount !== null && en.optionCount !== null && mr.optionCount !== en.optionCount) {
    issues.push({
      examId: row.exam_id,
      questionId: row.id,
      qNo: row.q_no,
      field: "options",
      message: `Option count mismatch: mr=${mr.optionCount}, en=${en.optionCount}.`,
    });
  }

  const isCanceled = row.is_canceled === 1;
  const maxOptions = mr.optionCount ?? en.optionCount ?? 4;

  if (!isCanceled) {
    if (
      row.correct_option === null ||
      !Number.isInteger(row.correct_option) ||
      row.correct_option < 1 ||
      row.correct_option > maxOptions
    ) {
      issues.push({
        examId: row.exam_id,
        questionId: row.id,
        qNo: row.q_no,
        field: "correct_option",
        message: `Expected 1-based answer key in 1..${maxOptions}, got ${String(row.correct_option)}.`,
      });
    }
  }

  if (row.has_image === 1 && (!row.image_url || row.image_url.trim().length === 0)) {
    issues.push({
      examId: row.exam_id,
      questionId: row.id,
      qNo: row.q_no,
      field: "image_url",
      message: "has_image is 1 but image_url is empty.",
    });
  }

  if (row.image_url && row.image_url.trim().length > 0 && assetExists) {
    if (!assetExists(row.image_url.trim())) {
      issues.push({
        examId: row.exam_id,
        questionId: row.id,
        qNo: row.q_no,
        field: "image_url",
        message: `Image asset not found for '${row.image_url}'.`,
      });
    }
  }

  return issues;
}