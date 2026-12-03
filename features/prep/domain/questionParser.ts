export interface MatchPair {
  leftLabel: string;
  leftText: string;
  rightLabel: string;
  rightText: string;
}

export interface MatchColumnHeader {
  left: string;
  right: string;
}

export interface ParsedQuestionLang {
  preamble?: string | null;
  question: string;
  matchPairs?: MatchPair[];
  matchColumnHeaders?: MatchColumnHeader[];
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

function extractMatchColumnHeaders(
  question: string,
  hasMatchPairs: boolean
): { cleanQuestion: string; matchColumnHeaders: MatchColumnHeader[] } {
  if (!hasMatchPairs || !question.includes("\t")) {
    return { cleanQuestion: question, matchColumnHeaders: [] };
  }

  const lines = question.split(/\r?\n/);
  const remainingLines: string[] = [];
  const matchColumnHeaders: MatchColumnHeader[] = [];

  for (const line of lines) {
    if (line.includes("\t")) {
      const parts = line
        .split(/\t+/)
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
      if (parts.length >= 2) {
        matchColumnHeaders.push({
          left: parts[0],
          right: parts.slice(1).join(" "),
        });
        continue;
      }
    }
    remainingLines.push(line);
  }

  return {
    cleanQuestion: remainingLines.join("\n").trim(),
    matchColumnHeaders,
  };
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
      matchColumnHeaders: [],
      options: [],
      isImageOptions: false,
    };
  }

  const preamble =
    typeof parsed.preamble === "string" && parsed.preamble.trim().length > 0
      ? parsed.preamble.trim()
      : null;

  const rawQuestion =
    typeof parsed.question === "string" ? parsed.question.trim() : "";

  const matchPairs = parseMatchPairs(parsed.match_pairs);
  const { cleanQuestion: question, matchColumnHeaders } =
    extractMatchColumnHeaders(rawQuestion, matchPairs.length > 0);

  if (!Array.isArray(parsed.options) || parsed.options.length === 0) {
    return {
      preamble,
      question,
      matchPairs,
      matchColumnHeaders,
      options: [],
      isImageOptions: false,
    };
  }

  if (parsed.options.length === 1 && parsed.options[0] === null) {
    return {
      preamble,
      question,
      matchPairs,
      matchColumnHeaders,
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
    matchColumnHeaders,
    options,
    isImageOptions: false,
  };
}
