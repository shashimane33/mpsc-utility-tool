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
import { listUserMistakeItems } from "@/features/prep/repositories/studyToolsRepository";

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

  it("handles 100-question Exam & Practice lifecycles and deadline_at auto-submit expiry", async () => {
    const fullExamId = "att-full-100-exam-2024";
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES (?, 'Full 100Q Exam 2024', 'group_c', 'prelims', 2024, 'GS', 60, 1, 0.25, ?, 'published')`
    )
      .bind(fullExamId, fullExamId)
      .run();

    const subjects = ["Polity", "History", "Geography", "Economics", "Science"];
    const insertStmts = [];
    for (let i = 1; i <= 100; i++) {
      const isCanceled = i > 98 ? 1 : 0;
      insertStmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO pyq_questions (
            id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
          ) VALUES (?, ?, ?, ?, '{"question":"प्र","options":["अ","ब","क","ड"]}', '{"question":"Q","options":["A","B","C","D"]}', ?, ?)`
        ).bind(
          `full100-q${i}`,
          fullExamId,
          i,
          subjects[(i - 1) % subjects.length],
          isCanceled ? null : ((i - 1) % 4) + 1,
          isCanceled
        )
      );
    }
    await env.DB.batch(insertStmts);

    // 1. 100-question Exam Mode + deadline_at expiry (auto_submitted)
    const examCreated = await createOfficialAttempt(env.DB, "user-100-exam", fullExamId, "exam");
    const loadedExam = await getAttemptWithQuestions(env.DB, "user-100-exam", examCreated.attemptId);
    expect(loadedExam?.questions).toHaveLength(100);

    // 60 correct, 20 wrong, 18 unattempted (visited), 2 canceled
    const examBatch = loadedExam!.questions.map((q, idx) => {
      if (q.is_canceled === 1) {
        return {
          attemptQuestionId: q.attempt_question_id,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        };
      }
      if (idx < 60) {
        return {
          attemptQuestionId: q.attempt_question_id,
          selectedOption: q.correct_option,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        };
      }
      if (idx < 80) {
        return {
          attemptQuestionId: q.attempt_question_id,
          selectedOption: q.correct_option === 1 ? 2 : 1,
          isVisited: true,
          isMarkedForReview: true,
          clientRevision: 1,
        };
      }
      return {
        attemptQuestionId: q.attempt_question_id,
        selectedOption: null,
        isVisited: true,
        isMarkedForReview: false,
        clientRevision: 1,
      };
    });

    await upsertAttemptAnswersBatch(env.DB, "user-100-exam", examCreated.attemptId, {
      answers: examBatch,
    });

    const expiredNowMs = Date.now() + 61 * 60 * 1000;
    expect(computeRemainingSeconds(loadedExam!.attempt, expiredNowMs)).toBe(0);

    const examSummary = await submitAttempt(env.DB, "user-100-exam", examCreated.attemptId, {
      autoSubmitted: true,
      nowMs: expiredNowMs,
    });
    expect(examSummary?.correctCount).toBe(60);
    expect(examSummary?.incorrectCount).toBe(20);
    expect(examSummary?.unattemptedCount).toBe(18);
    expect(examSummary?.canceledCount).toBe(2);
    expect(examSummary?.netScore).toBe(55);

    const afterExamSubmit = await getAttemptWithQuestions(
      env.DB,
      "user-100-exam",
      examCreated.attemptId
    );
    expect(afterExamSubmit?.attempt.status).toBe("auto_submitted");

    // 2. 100-question Practice Mode lifecycle
    const practiceCreated = await createOfficialAttempt(
      env.DB,
      "user-100-practice",
      fullExamId,
      "practice"
    );
    const loadedPractice = await getAttemptWithQuestions(
      env.DB,
      "user-100-practice",
      practiceCreated.attemptId
    );
    expect(loadedPractice?.questions).toHaveLength(100);

    const pQ1 = loadedPractice!.questions[0];
    const pCheck = await checkPracticeQuestion(
      env.DB,
      "user-100-practice",
      practiceCreated.attemptId,
      pQ1.attempt_question_id,
      pQ1.correct_option!,
      1
    );
    expect(pCheck?.isCorrect).toBe(true);

    const practiceSummary = await submitAttempt(
      env.DB,
      "user-100-practice",
      practiceCreated.attemptId
    );
    expect(practiceSummary?.correctCount).toBe(1);
    expect(practiceSummary?.scoredQuestions).toBe(98);
  });

  it("clamps remainingSeconds monotonically on resume and guards against rapid duplicate creates", async () => {
    await seedExam();

    // Concurrent double-tap create without discardExisting returns same attemptId cleanly
    const [r1, r2] = await Promise.all([
      createOfficialAttempt(env.DB, "user-race-1", examId, "exam"),
      createOfficialAttempt(env.DB, "user-race-1", examId, "exam"),
    ]);
    expect(r1.attemptId).toBe(r2.attemptId);

    // Rapid discardExisting within < 3s on untouched version=1 attempt reuses it instead of discarding
    const rapidDiscard = await createOfficialAttempt(
      env.DB,
      "user-race-1",
      examId,
      "exam",
      { discardExisting: true }
    );
    expect(rapidDiscard.resumed).toBe(true);
    expect(rapidDiscard.attemptId).toBe(r1.attemptId);

    // Clamped remainingSeconds on explicit pause -> resume
    const paused = await pauseAttempt(env.DB, "user-race-1", r1.attemptId);
    expect(paused?.status).toBe("paused");

    // Lower value (3000) is accepted
    const t1 = Date.now() + 5_000;
    const resumedLower = await resumeAttempt(env.DB, "user-race-1", r1.attemptId, {
      nowMs: t1,
      clientRemainingSeconds: 3000,
    });
    expect(resumedLower?.status).toBe("in_progress");
    expect(computeRemainingSeconds(resumedLower!, t1)).toBe(3000);

    // Higher value (3500) on auto-pause resume or re-pause is clamped down to <= 3000
    const resumedClamped = await resumeAttempt(env.DB, "user-race-1", r1.attemptId, {
      nowMs: t1 + 1_000,
      clientRemainingSeconds: 3500,
    });
    expect(computeRemainingSeconds(resumedClamped!, t1 + 1_000)).toBe(3000);
  });

  it("enforces Mistake Notebook 20% attempted + is_visited threshold for unattempted questions while always logging wrong answers", async () => {
    const thresholdExamId = "att-threshold-10q";
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES (?, 'Threshold 10Q Exam', 'group_c', 'prelims', 2024, 'GS', 60, 1, 0.25, ?, 'published')`
    )
      .bind(thresholdExamId, thresholdExamId)
      .run();

    const qStmts = [];
    for (let i = 1; i <= 10; i++) {
      qStmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO pyq_questions (
            id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
          ) VALUES (?, ?, ?, 'Polity', '{"question":"प्र","options":["अ","ब","क","ड"]}', '{"question":"Q","options":["A","B","C","D"]}', 1, 0)`
        ).bind(`thr-q${i}`, thresholdExamId, i)
      );
    }
    await env.DB.batch(qStmts);

    // Case 1: Only 1/10 attempted (10% < 20% threshold) and wrong, plus 3 visited unattempted.
    // Wrong answer IS logged; visited unattempted questions are NOT logged.
    const lowUser = "user-thr-low";
    const lowAttempt = await createOfficialAttempt(env.DB, lowUser, thresholdExamId, "exam");
    const lowLoaded = await getAttemptWithQuestions(env.DB, lowUser, lowAttempt.attemptId);
    await upsertAttemptAnswersBatch(env.DB, lowUser, lowAttempt.attemptId, {
      answers: [
        {
          attemptQuestionId: lowLoaded!.questions[0].attempt_question_id,
          selectedOption: 2, // wrong
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: lowLoaded!.questions[1].attempt_question_id,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: lowLoaded!.questions[2].attempt_question_id,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
      ],
    });
    await submitAttempt(env.DB, lowUser, lowAttempt.attemptId);

    const lowMistakes = await listUserMistakeItems(env.DB, lowUser);
    expect(lowMistakes.summary.wrongCount).toBe(1);
    expect(lowMistakes.summary.unattemptedCount).toBe(0);

    // Case 2: 2/10 attempted (20% == ceil(10 * 0.2)), 2 visited unattempted, 6 unvisited unattempted.
    // Wrong answer + the 2 visited unattempted ARE logged; the 6 unvisited are NOT logged.
    const highUser = "user-thr-high";
    const highAttempt = await createOfficialAttempt(env.DB, highUser, thresholdExamId, "exam");
    const highLoaded = await getAttemptWithQuestions(env.DB, highUser, highAttempt.attemptId);
    await upsertAttemptAnswersBatch(env.DB, highUser, highAttempt.attemptId, {
      answers: [
        {
          attemptQuestionId: highLoaded!.questions[0].attempt_question_id,
          selectedOption: 2, // wrong
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: highLoaded!.questions[1].attempt_question_id,
          selectedOption: 1, // correct
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: highLoaded!.questions[2].attempt_question_id,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: highLoaded!.questions[3].attempt_question_id,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
      ],
    });
    await submitAttempt(env.DB, highUser, highAttempt.attemptId);

    const highMistakes = await listUserMistakeItems(env.DB, highUser);
    expect(highMistakes.summary.wrongCount).toBe(1);
    expect(highMistakes.summary.unattemptedCount).toBe(2);
    expect(highMistakes.summary.totalCount).toBe(3);
  });
});