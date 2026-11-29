export interface ParsedQuestionLang {
  question: string;
  options: string[];
  isImageOptions: boolean;
}

interface RawLangPayload {
  question?: unknown;
  options?: unknown;
}

const IMAGE_OPTION_LABELS = ["Option 1", "Option 2", "Option 3", "Option 4"];

export function parseQuestionLangJson(raw: string): ParsedQuestionLang {
  let parsed: RawLangPayload;
  try {
    parsed = JSON.parse(raw) as RawLangPayload;
  } catch {
    return { question: "", options: [], isImageOptions: false };
  }

  const question = typeof parsed.question === "string" ? parsed.question.trim() : "";

  if (!Array.isArray(parsed.options) || parsed.options.length === 0) {
    return { question, options: [], isImageOptions: false };
  }

  if (parsed.options.length === 1 && parsed.options[0] === null) {
    return {
      question,
      options: IMAGE_OPTION_LABELS,
      isImageOptions: true,
    };
  }

  const options = parsed.options
    .filter((opt): opt is string => typeof opt === "string")
    .map((opt) => opt.trim());

  return { question, options, isImageOptions: false };
}