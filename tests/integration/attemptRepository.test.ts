import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  checkPracticeQuestion,
  computeRemainingSeconds,
  createOfficialAttempt,
  discardAttempt,
  getAttemptWithQuestions,
  pauseAttempt,
  resumeAttempt,
  submitAttempt,
  upsertAttemptAnswersBatch,
} from "@/features/prep/repositories/attemptRepository";

describe("attemptRepository (0003_prep_attempts schema)", () => {
  const userA = "user-a-test";
  const userB = "user-b-test";
  const examId = "att-test-exam-2018";

  async function seedExam() {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES (?, 'Test Exam 2018', 'group_c', 'prelims', 2018, 'GS', 60, 1, 0.25, ?, 'published')`
    )
      .bind(examId, examId)
      .run();

    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_questions (
        id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
      ) VALUES
        ('att-q1', ?, 1, 'Polity', '{"question":"प्र1","options":["अ","ब","क","ड"]}', '{"question":"Q1","options":["A","B","C","D"]}', 2, 0),
        ('att-q2', ?, 2, 'History', '{"question":"प्र2","options":["अ","ब","क","ड"]}', '{"question":"Q2","options":["A","B","C","D"]}', 3, 0),
        ('att-q3', ?, 3, 'Science', '{"question":"प्र3","options":["अ","ब","क","ड"]}', '{"question":"Q3","options":["A","B","C","D"]}', NULL, 1)`
    )
      .bind(examId, examId, examId)
      .run();
  }

  it("snapshots immutably, rejects stale revisions, handles pause/resume, and submits idempotently", async () => {
    await seedExam();

    const first = await createOfficialAttempt(env.DB, userA, examId, "exam");
    expect(first.resumed).toBe(false);

    // Calling again without discardExisting resumes the active attempt
    const second = await createOfficialAttempt(env.DB, userA, examId, "exam");
    expect(second.resumed).toBe(true);
    expect(second.attemptId).toBe(first.attemptId);

    // Cross-user isolation
    expect(await getAttemptWithQuestions(env.DB, userB, first.attemptId)).toBeNull();

    const loaded = await getAttemptWithQuestions(env.DB, userA, first.attemptId);
    expect(loaded?.questions).toHaveLength(3);
    const q1 = loaded!.questions[0];
    const q2 = loaded!.questions[1];

    // Mutate source PYQ after snapshot creation — must not affect historical attempt
    await env.DB.prepare(
      `UPDATE pyq_questions SET correct_option = 4 WHERE id = 'att-q1'`
    ).run();

    // Save newer revision (rev 2) then send stale older revision (rev 1)
    await upsertAttemptAnswersBatch(env.DB, userA, first.attemptId, {
      language: "en",
      answers: [
        {
          attemptQuestionId: q1.attempt_question_id,
          selectedOption: 2,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 2,
        },
        {
          attemptQuestionId: q2.attempt_question_id,
          selectedOption: 1,
          isVisited: true,
          isMarkedForReview: true,
          clientRevision: 1,
        },
      ],
    });

    // Stale revision 1 on q1 must NOT overwrite option 2 with option 4
    await upsertAttemptAnswersBatch(env.DB, userA, first.attemptId, {
      answers: [
        {
          attemptQuestionId: q1.attempt_question_id,
          selectedOption: 4,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
      ],
    });

    const afterStale = await getAttemptWithQuestions(env.DB, userA, first.attemptId);
    expect(afterStale?.questions[0].selected_option).toBe(2);
    expect(afterStale?.attempt.language).toBe("en");

    // Server-authoritative pause and resume
    const paused = await pauseAttempt(env.DB, userA, first.attemptId);
    expect(paused?.status).toBe("paused");
    expect(paused?.deadline_at).toBeNull();
    expect(computeRemainingSeconds(paused!)).toBeGreaterThan(0);

    const resumed = await resumeAttempt(env.DB, userA, first.attemptId);
    expect(resumed?.status).toBe("in_progress");
    expect(resumed?.deadline_at).not.toBeNull();

    // Submit & verify idempotent double-submit
    const summary1 = await submitAttempt(env.DB, userA, first.attemptId);
    const summary2 = await submitAttempt(env.DB, userA, first.attemptId);
    expect(summary1?.correctCount).toBe(1);
    expect(summary1?.incorrectCount).toBe(1);
    expect(summary1?.canceledCount).toBe(1);
    expect(summary1?.netScore).toBe(0.75);
    expect(summary2).toEqual(summary1);
  });

  it("supports Practice Mode per-question check and clean discard/start-over", async () => {
    await seedExam();

    const created = await createOfficialAttempt(env.DB, userB, examId, "practice");
    const loaded = await getAttemptWithQuestions(env.DB, userB, created.attemptId);
    const q2 = loaded!.questions[1];

    const check = await checkPracticeQuestion(
      env.DB,
      userB,
      created.attemptId,
      q2.attempt_question_id,
      3,
      1
    );
    expect(check?.isCorrect).toBe(true);
    expect(check?.correctOption).toBe(3);
    expect(check?.marksAwarded).toBe(1);

    const discarded = await discardAttempt(env.DB, userB, created.attemptId);
    expect(discarded).toBe(true);

    const fresh = await createOfficialAttempt(env.DB, userB, examId, "practice");
    expect(fresh.resumed).toBe(false);
    expect(fresh.attemptId).not.toBe(created.attemptId);
  });
});