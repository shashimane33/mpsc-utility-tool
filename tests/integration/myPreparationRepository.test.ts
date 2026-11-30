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
});
