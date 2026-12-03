export interface ScorableQuestion {
  questionId: string;
  subject: string;
  selectedOption: number | null;
  correctOption: number | null;
  isCanceled: boolean;
  marksPositive: number;
  marksNegative: number;
}

export interface QuestionScoreResult {
  questionId: string;
  isCorrect: boolean | null; // null when unattempted or canceled
  marksAwarded: number;
}

export interface SubjectScoreSummary {
  subject: string;
  total: number;
  canceled: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  netScore: number;
  maxScore: number;
  accuracyPercent: number;
}

export interface AttemptScoreSummary {
  totalQuestions: number;
  scoredQuestions: number;
  canceledCount: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  positiveMarks: number;
  negativeMarks: number;
  netScore: number;
  maxScore: number;
  accuracyPercent: number;
  perQuestion: QuestionScoreResult[];
  bySubject: SubjectScoreSummary[];
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function scoreAttemptQuestions(
  questions: ScorableQuestion[]
): AttemptScoreSummary {
  let canceledCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  let positiveMarks = 0;
  let negativeMarks = 0;
  let maxScore = 0;

  const perQuestion: QuestionScoreResult[] = [];
  const subjectMap = new Map<string, SubjectScoreSummary>();

  for (const q of questions) {
    let sub = subjectMap.get(q.subject);
    if (!sub) {
      sub = {
        subject: q.subject,
        total: 0,
        canceled: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        netScore: 0,
        maxScore: 0,
        accuracyPercent: 0,
      };
      subjectMap.set(q.subject, sub);
    }

    sub.total += 1;

    if (q.isCanceled) {
      canceledCount += 1;
      sub.canceled += 1;
      perQuestion.push({
        questionId: q.questionId,
        isCorrect: null,
        marksAwarded: 0,
      });
      continue;
    }

    maxScore += q.marksPositive;
    sub.maxScore += q.marksPositive;

    if (q.selectedOption === null) {
      unattemptedCount += 1;
      sub.unattempted += 1;
      perQuestion.push({
        questionId: q.questionId,
        isCorrect: null,
        marksAwarded: 0,
      });
      continue;
    }

    sub.attempted += 1;

    if (q.correctOption !== null && q.selectedOption === q.correctOption) {
      correctCount += 1;
      sub.correct += 1;
      positiveMarks += q.marksPositive;
      sub.netScore += q.marksPositive;
      perQuestion.push({
        questionId: q.questionId,
        isCorrect: true,
        marksAwarded: round2(q.marksPositive),
      });
    } else {
      incorrectCount += 1;
      sub.incorrect += 1;
      negativeMarks += q.marksNegative;
      sub.netScore -= q.marksNegative;
      perQuestion.push({
        questionId: q.questionId,
        isCorrect: false,
        marksAwarded: round2(-q.marksNegative),
      });
    }
  }

  const attemptedCount = correctCount + incorrectCount;
  const scoredQuestions = questions.length - canceledCount;
  const netScore = round2(positiveMarks - negativeMarks);
  const accuracyPercent =
    attemptedCount > 0 ? round2((correctCount / attemptedCount) * 100) : 0;

  const bySubject = Array.from(subjectMap.values())
    .map((s) => ({
      ...s,
      netScore: round2(s.netScore),
      maxScore: round2(s.maxScore),
      accuracyPercent:
        s.attempted > 0 ? round2((s.correct / s.attempted) * 100) : 0,
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject));

  return {
    totalQuestions: questions.length,
    scoredQuestions,
    canceledCount,
    attemptedCount,
    correctCount,
    incorrectCount,
    unattemptedCount,
    positiveMarks: round2(positiveMarks),
    negativeMarks: round2(negativeMarks),
    netScore,
    maxScore: round2(maxScore),
    accuracyPercent,
    perQuestion,
    bySubject,
  };
}