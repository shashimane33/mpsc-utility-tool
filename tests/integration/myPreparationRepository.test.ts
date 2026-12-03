import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  createOfficialAttempt,
  discardAttempt,
  getAttemptWithQuestions,
  submitAttempt,
  upsertAttemptAnswersBatch,
} from "@/features/prep/repositories/attemptRepository";
import { upsertBookmark } from "@/features/prep/repositories/studyToolsRepository";
import { createCustomPracticeAttempt } from "@/features/prep/repositories/customPracticeRepository";
import { getMyPreparationSummary } from "@/features/prep/repositories/myPreparationRepository";

describe("myPreparationRepository (Step 6C)", () => {
  const emptyUser = "prep-dash-empty-user";
  const activeUser = "prep-dash-active-user";
  const examId = "prep-dash-exam-2021";

  async function seedDashboardExam() {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES (?, 'Dashboard Exam 2021', 'group_c', 'prelims', 2021, 'GS', 60, 1, 0.25, ?, 'published')`
    )
      .bind(examId, examId)
      .run();

    // Seed:
    // - 10 Polity (will get 3/10 = 30% -> Weak)
    // - 10 History (will get 6/10 = 60% -> Moderate)
    // - 10 Economics (will get 8/10 = 80% -> Strong)
    // - 3 Science (will get 0/3 = 0% -> insufficient_data because < 10!)
    // - 1 Geography (canceled -> excluded from subject mastery)
    const specs: Array<[string, number, string, number]> = [];
    for (let i = 1; i <= 10; i++) {
      specs.push([`mp-pol-${i}`, i, "Polity", 0]);
    }
    for (let i = 1; i <= 10; i++) {
      specs.push([`mp-his-${i}`, 10 + i, "History", 0]);
    }
    for (let i = 1; i <= 10; i++) {
      specs.push([`mp-eco-${i}`, 20 + i, "Economics", 0]);
    }
    for (let i = 1; i <= 3; i++) {
      specs.push([`mp-sci-${i}`, 30 + i, "Science", 0]);
    }
    specs.push(["mp-geo-canceled", 34, "Geography", 1]);

    for (const [id, qNo, subject, isCanceled] of specs) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO pyq_questions (
          id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
        ) VALUES (?, ?, ?, ?, '{"question":"प्र","options":["अ","ब","क","ड"]}', '{"question":"Q","options":["A","B","C","D"]}', ?, ?)`
      )
        .bind(id, examId, qNo, subject, isCanceled ? null : 2, isCanceled)
        .run();
    }
  }

  it("returns clean empty state for new user with zero attempts", async () => {
    const summary = await getMyPreparationSummary(env.DB, emptyUser);

    expect(summary.overview).toEqual({
      submittedOfficialCount: 0,
      submittedCustomCount: 0,
      totalSubmittedAttempts: 0,
      totalSolved: 0,
      totalCorrect: 0,
      overallAccuracyPercent: 0,
      totalActiveTimeSeconds: 0,
      bookmarkCount: 0,
      mistakesNeedsPracticeCount: 0,
      mistakesImprovedCount: 0,
    });
    expect(summary.subjects).toEqual([]);
    expect(summary.officialPapersProgress).toEqual([]);
    expect(summary.activeAttempts).toEqual([]);
    expect(summary.recentAttempts).toEqual([]);
  });

  it("computes subject mastery with 10-question threshold, excludes canceled & discarded, and counts bookmarks/mistakes", async () => {
    await seedDashboardExam();

    // 1. Create and discard an attempt (must never appear in dashboard or analytics)
    const discardedAtt = await createOfficialAttempt(
      env.DB,
      activeUser,
      examId,
      "practice"
    );
    await discardAttempt(env.DB, activeUser, discardedAtt.attemptId);

    // 2. Create and submit an official exam attempt
    const examAtt = await createOfficialAttempt(
      env.DB,
      activeUser,
      examId,
      "exam"
    );
    const loaded = await getAttemptWithQuestions(
      env.DB,
      activeUser,
      examAtt.attemptId
    );

    const answers = loaded!.questions
      .filter((q) => q.is_canceled === 0)
      .map((q) => {
        let selectedOption: number | null = 1; // wrong by default (correct is 2)
        if (q.subject === "Polity" && q.original_q_no <= 3) selectedOption = 2; // 3/10 = 30%
        if (q.subject === "History" && q.original_q_no <= 16) selectedOption = 2; // 6/10 = 60%
        if (q.subject === "Economics" && q.original_q_no <= 28) selectedOption = 2; // 8/10 = 80%
        // Science: 0/3 = 0% (still insufficient_data because < 10)
        return {
          attemptQuestionId: q.attempt_question_id,
          selectedOption,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        };
      });

    await upsertAttemptAnswersBatch(env.DB, activeUser, examAtt.attemptId, {
      answers,
    });
    await submitAttempt(env.DB, activeUser, examAtt.attemptId);

    // 3. Create one active unfinished practice attempt + 1 bookmark
    const activePractice = await createOfficialAttempt(
      env.DB,
      activeUser,
      examId,
      "practice"
    );
    await upsertBookmark(env.DB, activeUser, "mp-pol-1");

    const summary = await getMyPreparationSummary(env.DB, activeUser);

    expect(summary.overview.submittedOfficialCount).toBe(1);
    expect(summary.overview.totalSolved).toBe(33);
    expect(summary.overview.totalCorrect).toBe(17);
    expect(summary.overview.overallAccuracyPercent).toBe(51.5);
    expect(summary.overview.bookmarkCount).toBe(1);
    expect(summary.overview.mistakesNeedsPracticeCount).toBe(16);

    // Active vs Recent separation (discarded excluded)
    expect(summary.activeAttempts).toHaveLength(1);
    expect(summary.activeAttempts[0]!.id).toBe(activePractice.attemptId);
    expect(summary.recentAttempts).toHaveLength(1);
    expect(summary.recentAttempts[0]!.id).toBe(examAtt.attemptId);

    // Canceled Geography must not appear; Weak must sort first; Science < 10 must be insufficient_data
    expect(summary.subjects.map((s) => s.subject)).toEqual([
      "Polity",
      "History",
      "Economics",
      "Science",
    ]);
    expect(summary.subjects[0]!.masteryBand).toBe("weak");
    expect(summary.subjects[1]!.masteryBand).toBe("moderate");
    expect(summary.subjects[2]!.masteryBand).toBe("strong");
    expect(summary.subjects[3]!.masteryBand).toBe("insufficient_data");
    expect(summary.subjects[3]!.attemptedCount).toBe(3);
  });

  it("reconciles overview totals, subject breakdown sums, and Best/Latest official paper scores against raw attempt rows", async () => {
    await seedDashboardExam();
    const reconUser = "prep-dash-reconcile-user";

    async function submitOfficialWithScore(
      mode: "exam" | "practice",
      correctTarget: number
    ) {
      const att = await createOfficialAttempt(env.DB, reconUser, examId, mode);
      const loaded = await getAttemptWithQuestions(
        env.DB,
        reconUser,
        att.attemptId
      );
      let remainingCorrect = correctTarget;
      const answers = loaded!.questions
        .filter((q) => q.is_canceled === 0)
        .map((q) => {
          const pickCorrect = remainingCorrect > 0;
          if (pickCorrect) remainingCorrect -= 1;
          return {
            attemptQuestionId: q.attempt_question_id,
            selectedOption: pickCorrect ? 2 : 1,
            isVisited: true,
            isMarkedForReview: false,
            clientRevision: 1,
          };
        });
      await upsertAttemptAnswersBatch(env.DB, reconUser, att.attemptId, {
        answers,
      });
      await submitAttempt(env.DB, reconUser, att.attemptId);
      return att.attemptId;
    }

    // Exam Attempt 1 (high score: 25/33 correct -> 25 - 8*0.25 = 23.0)
    await submitOfficialWithScore("exam", 25);
    // Exam Attempt 2 (latest, lower score: 15/33 correct -> 15 - 18*0.25 = 10.5 -> delta = -12.5)
    const latestExamAttId = await submitOfficialWithScore("exam", 15);
    // Practice Attempt 1 (never mixed with Exam Mode: 30/33 correct -> 30 - 3*0.25 = 29.25 -> delta = 0)
    const latestPracticeAttId = await submitOfficialWithScore("practice", 30);

    // Custom Practice attempt (must count in overview + subject breakdown, NOT in officialPapersProgress)
    const customAtt = await createCustomPracticeAttempt(env.DB, reconUser, {
      years: [2021],
      subjects: ["Polity"],
      requestedCount: 5,
      language: "mr",
    });
    const customLoaded = await getAttemptWithQuestions(
      env.DB,
      reconUser,
      customAtt.attemptId
    );
    await upsertAttemptAnswersBatch(env.DB, reconUser, customAtt.attemptId, {
      answers: customLoaded!.questions.map((q, idx) => ({
        attemptQuestionId: q.attempt_question_id,
        selectedOption: idx < 4 ? 2 : null, // 4 correct, 1 unattempted
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 1,
      })),
    });
    await submitAttempt(env.DB, reconUser, customAtt.attemptId);

    const summary = await getMyPreparationSummary(env.DB, reconUser);

    // Query raw D1 rows directly for ground-truth reconciliation
    const rawAttemptTotals = await env.DB.prepare(
      `SELECT
         COUNT(*) AS total_attempts,
         SUM(CASE WHEN attempt_kind = 'official_paper' THEN 1 ELSE 0 END) AS official_count,
         SUM(CASE WHEN attempt_kind = 'custom_practice' THEN 1 ELSE 0 END) AS custom_count,
         SUM(answered_count) AS sum_answered,
         SUM(correct_count) AS sum_correct
       FROM prep_attempts
       WHERE user_id = ? AND status IN ('submitted', 'auto_submitted')`
    )
      .bind(reconUser)
      .first<Record<string, number>>();

    const rawAnswerRows = await env.DB.prepare(
      `SELECT
         SUM(CASE WHEN a.selected_option IS NOT NULL THEN 1 ELSE 0 END) AS raw_attempted,
         SUM(CASE WHEN a.selected_option IS NOT NULL AND a.selected_option = q.correct_option THEN 1 ELSE 0 END) AS raw_correct,
         SUM(CASE WHEN a.selected_option IS NOT NULL AND a.selected_option != q.correct_option THEN 1 ELSE 0 END) AS raw_incorrect
       FROM prep_attempts att
       INNER JOIN prep_attempt_questions q ON q.attempt_id = att.id
       LEFT JOIN prep_attempt_answers a
         ON a.attempt_id = att.id AND a.attempt_question_id = q.id
       WHERE att.user_id = ?
         AND att.status IN ('submitted', 'auto_submitted')
         AND q.is_canceled = 0`
    )
      .bind(reconUser)
      .first<Record<string, number>>();

    // 1. Overview reconciliation
    expect(summary.overview.totalSubmittedAttempts).toBe(
      Number(rawAttemptTotals!.total_attempts)
    );
    expect(summary.overview.submittedOfficialCount).toBe(3);
    expect(summary.overview.submittedCustomCount).toBe(1);
    expect(summary.overview.totalSolved).toBe(Number(rawAttemptTotals!.sum_answered));
    expect(summary.overview.totalSolved).toBe(Number(rawAnswerRows!.raw_attempted));
    expect(summary.overview.totalCorrect).toBe(Number(rawAttemptTotals!.sum_correct));
    expect(summary.overview.totalCorrect).toBe(Number(rawAnswerRows!.raw_correct));

    // 2. Subject breakdown sums reconciliation
    const subjectAttemptedSum = summary.subjects.reduce(
      (acc, s) => acc + s.attemptedCount,
      0
    );
    const subjectCorrectSum = summary.subjects.reduce(
      (acc, s) => acc + s.correctCount,
      0
    );
    const subjectIncorrectSum = summary.subjects.reduce(
      (acc, s) => acc + s.incorrectCount,
      0
    );
    expect(subjectAttemptedSum).toBe(summary.overview.totalSolved);
    expect(subjectCorrectSum).toBe(summary.overview.totalCorrect);
    expect(subjectIncorrectSum).toBe(Number(rawAnswerRows!.raw_incorrect));

    // 3. Official Papers Progress Best vs. Latest reconciliation (Exam & Practice isolated)
    expect(summary.officialPapersProgress).toHaveLength(2);
    const examProgress = summary.officialPapersProgress.find(
      (p) => p.mode === "exam"
    )!;
    const practiceProgress = summary.officialPapersProgress.find(
      (p) => p.mode === "practice"
    )!;

    expect(examProgress.attemptsCount).toBe(2);
    expect(examProgress.bestMarks).toBe(23);
    expect(examProgress.latestMarks).toBe(10.5);
    expect(examProgress.deltaMarks).toBe(-12.5);
    expect(examProgress.marksMaximum).toBe(33);
    expect(examProgress.latestAttemptId).toBe(latestExamAttId);

    expect(practiceProgress.attemptsCount).toBe(1);
    expect(practiceProgress.bestMarks).toBe(29.25);
    expect(practiceProgress.latestMarks).toBe(29.25);
    expect(practiceProgress.deltaMarks).toBe(0);
    expect(practiceProgress.marksMaximum).toBe(33);
    expect(practiceProgress.latestAttemptId).toBe(latestPracticeAttId);
  });
});
