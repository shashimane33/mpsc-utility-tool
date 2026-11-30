export interface MatchPair {
  leftLabel: string;
  leftText: string;
  rightLabel: string;
  rightText: string;
}

export interface ParsedQuestionLang {
  preamble?: string | null;
  question: string;
  matchPairs?: MatchPair[];
  options: string[];
  isImageOptions: boolean;
}

interface RawMatchPair {
  left_label?: unknown;
  left_text?: unknown;
  right_label?: unknown;
  right_text?: unknown;
}

interface RawLangPayload {
  preamble?: unknown;
  question?: unknown;
  match_pairs?: unknown;
  options?: unknown;
}

const IMAGE_OPTION_LABELS = ["Option 1", "Option 2", "Option 3", "Option 4"];

function parseMatchPairs(raw: unknown): MatchPair[] {
  if (!Array.isArray(raw)) return [];

  const pairs: MatchPair[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as RawMatchPair;
    const leftLabel =
      typeof rec.left_label === "string" ? rec.left_label.trim() : "";
    const leftText =
      typeof rec.left_text === "string" ? rec.left_text.trim() : "";
    const rightLabel =
      typeof rec.right_label === "string" ? rec.right_label.trim() : "";
    const rightText =
      typeof rec.right_text === "string" ? rec.right_text.trim() : "";

    if (!leftLabel && !leftText && !rightLabel && !rightText) continue;
    pairs.push({ leftLabel, leftText, rightLabel, rightText });
  }
  return pairs;
}

export function parseQuestionLangJson(raw: string): ParsedQuestionLang {
  let parsed: RawLangPayload;
  try {
    parsed = JSON.parse(raw) as RawLangPayload;
  } catch {
    return {
      preamble: null,
      question: "",
      matchPairs: [],
      options: [],
      isImageOptions: false,
    };
  }

  const preamble =
    typeof parsed.preamble === "string" && parsed.preamble.trim().length > 0
      ? parsed.preamble.trim()
      : null;

  const question =
    typeof parsed.question === "string" ? parsed.question.trim() : "";

  const matchPairs = parseMatchPairs(parsed.match_pairs);

  if (!Array.isArray(parsed.options) || parsed.options.length === 0) {
    return {
      preamble,
      question,
      matchPairs,
      options: [],
      isImageOptions: false,
    };
  }

  if (parsed.options.length === 1 && parsed.options[0] === null) {
    return {
      preamble,
      question,
      matchPairs,
      options: IMAGE_OPTION_LABELS,
      isImageOptions: true,
    };
  }

  const options = parsed.options
    .filter((opt): opt is string => typeof opt === "string")
    .map((opt) => opt.trim());

  return {
    preamble,
    question,
    matchPairs,
    options,
    isImageOptions: false,
  };
}
