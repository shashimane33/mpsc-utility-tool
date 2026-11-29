export type QuestionPaletteState =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked_for_review"
  | "answered_and_marked";

export interface PaletteInput {
  isVisited: boolean;
  selectedOption: number | null;
  isMarkedForReview: boolean;
}

export function derivePaletteState(input: PaletteInput): QuestionPaletteState {
  const hasAnswer = input.selectedOption !== null;

  if (hasAnswer && input.isMarkedForReview) {
    return "answered_and_marked";
  }
  if (hasAnswer) {
    return "answered";
  }
  if (input.isMarkedForReview) {
    return "marked_for_review";
  }
  if (input.isVisited) {
    return "not_answered";
  }
  return "not_visited";
}

export interface PaletteSummary {
  not_visited: number;
  not_answered: number;
  answered: number;
  marked_for_review: number;
  answered_and_marked: number;
}

export function summarizePalette(items: PaletteInput[]): PaletteSummary {
  const summary: PaletteSummary = {
    not_visited: 0,
    not_answered: 0,
    answered: 0,
    marked_for_review: 0,
    answered_and_marked: 0,
  };

  for (const item of items) {
    summary[derivePaletteState(item)] += 1;
  }

  return summary;
}