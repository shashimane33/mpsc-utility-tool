import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  checkPracticeQuestion,
  createOfficialAttempt,
  discardAttempt,
  getAttemptWithQuestions,
  submitAttempt,
  upsertAttemptAnswersBatch,
} from "@/features/prep/repositories/attemptRepository";
import {
  createStudyToolPracticeAttempt,
  getUserBookmarkedQuestionIds,
  listUserBookmarks,
  listUserMistakeItems,
  removeBookmark,
  upsertBookmark,
} from "@/features/prep/repositories/studyToolsRepository";

describe("studyToolsRepository (0004_prep_study_tools schema)", () => {
  const userA = "study-user-a";
  const userB = "study-user-b";
  const pubExamId = "study-pub-exam-2019";
  const draftExamId = "study-draft-exam-2020";

  async function seedStudyFixtures() {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES
        (?, 'Published Study Exam 2019', 'group_c', 'prelims', 2019, 'GS', 60, 1, 0.25, ?, 'published'),
        (?, 'Draft Study Exam 2020', 'group_c', 'prelims', 2020, 'GS', 60, 1, 0.25, ?, 'draft')`
    )
      .bind(pubExamId, pubExamId, draftExamId, draftExamId)
      .run();

    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_questions (
        id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
      ) VALUES
        ('st-q1', ?, 1, 'Polity', '{"question":"प्र1","options":["अ","ब","क","ड"]}', '{"question":"Q1","options":["A","B","C","D"]}', 2, 0),
        ('st-q2', ?, 2, 'History', '{"question":"प्र2","options":["अ","ब","क","ड"]}', '{"question":"Q2","options":["A","B","C","D"]}', 3, 0),
        ('st-q3', ?, 3, 'Economics', '{"question":"प्र3","options":["अ","ब","क","ड"]}', '{"question":"Q3","options":["A","B","C","D"]}', 1, 0),
        ('st-q4', ?, 4, 'Science', '{"question":"प्र4","options":["अ","ब","क","ड"]}', '{"question":"Q4","options":["A","B","C","D"]}', NULL, 1),
        ('st-draft-q1', ?, 1, 'Polity', '{"question":"मसुदा","options":["अ","ब","क","ड"]}', '{"question":"Draft Q","options":["A","B","C","D"]}', 1, 0)`
    )
      .bind(pubExamId, pubExamId, pubExamId, pubExamId, draftExamId)
      .run();
  }

  it("supports idempotent bookmarks, published-only validation, user isolation, and practice launch", async () => {
    await seedStudyFixtures();

    // Draft exam question must be rejected
    const draftRes = await upsertBookmark(env.DB, userA, "st-draft-q1");
    expect(draftRes.foundPublishedQuestion).toBe(false);
    expect(draftRes.created).toBe(false);

    // Add bookmark idempotently
    const first = await upsertBookmark(env.DB, userA, "st-q1");
    expect(first).toEqual({ created: true, foundPublishedQuestion: true });

    const duplicate = await upsertBookmark(env.DB, userA, "st-q1");
    expect(duplicate).toEqual({ created: false, foundPublishedQuestion: true });

    await upsertBookmark(env.DB, userA, "st-q2");

    // Cross-user isolation
    const listB = await listUserBookmarks(env.DB, userB);
    expect(listB.items).toHaveLength(0);

    const listA = await listUserBookmarks(env.DB, userA);
    expect(listA.items).toHaveLength(2);
    expect(listA.subjects).toEqual(["History", "Polity"]);

    // Subject filter
    const polityOnly = await listUserBookmarks(env.DB, userA, {
      subject: "Polity",
    });
    expect(polityOnly.items).toHaveLength(1);
    expect(polityOnly.items[0].questionId).toBe("st-q1");

    // Batch set lookup
    const bookmarkedSet = await getUserBookmarkedQuestionIds(env.DB, userA, [
      "st-q1",
      "st-q3",
    ]);
    expect(bookmarkedSet.has("st-q1")).toBe(true);
    expect(bookmarkedSet.has("st-q3")).toBe(false);

    // Launch Practice drill from bookmarks
    const drill = await createStudyToolPracticeAttempt(
      env.DB,
      userA,
      "bookmarks",
      { language: "en" }
    );
    expect(drill.questionCount).toBe(2);
    const loadedDrill = await getAttemptWithQuestions(
      env.DB,
      userA,
      drill.attemptId
    );
    expect(loadedDrill?.attempt.attempt_kind).toBe("custom_practice");
    expect(loadedDrill?.attempt.mode).toBe("practice");
    expect(loadedDrill?.attempt.config_snapshot_json).toContain("bookmarks");

    // Remove bookmark
    expect(await removeBookmark(env.DB, userB, "st-q1")).toBe(false);
    expect(await removeBookmark(env.DB, userA, "st-q1")).toBe(true);
    const afterRemove = await listUserBookmarks(env.DB, userA);
    expect(afterRemove.items).toHaveLength(1);
  });

  it("ingests both wrong and unattempted questions on submit, avoids practice double-count, and transitions needs_practice -> improved while preserving wrong_count", async () => {
    await seedStudyFixtures();

    // 1. Official Exam Mode attempt:
    // - st-q1: Wrong selection (option 1 != 2)
    // - st-q2: Unattempted (null)
    // - st-q3: Correct selection (option 1 == 1) -> never tracked in Mistake Notebook
    // - st-q4: Cancelled -> excluded
    const examAttempt = await createOfficialAttempt(
      env.DB,
      userA,
      pubExamId,
      "exam"
    );
    const loadedExam = await getAttemptWithQuestions(
      env.DB,
      userA,
      examAttempt.attemptId
    );
    const q1 = loadedExam!.questions.find((q) => q.source_question_id === "st-q1")!;
    const q2 = loadedExam!.questions.find((q) => q.source_question_id === "st-q2")!;
    const q3 = loadedExam!.questions.find((q) => q.source_question_id === "st-q3")!;

    await upsertAttemptAnswersBatch(env.DB, userA, examAttempt.attemptId, {
      answers: [
        {
          attemptQuestionId: q1.attempt_question_id,
          selectedOption: 1,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: q2.attempt_question_id,
          selectedOption: null,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
        {
          attemptQuestionId: q3.attempt_question_id,
          selectedOption: 1,
          isVisited: true,
          isMarkedForReview: false,
          clientRevision: 1,
        },
      ],
    });

    await submitAttempt(env.DB, userA, examAttempt.attemptId);
    // Idempotent re-submit must NOT double-increment wrong_count
    await submitAttempt(env.DB, userA, examAttempt.attemptId);

    const mistakesAfterExam = await listUserMistakeItems(env.DB, userA);
    expect(mistakesAfterExam.summary.totalCount).toBe(2);
    expect(mistakesAfterExam.summary.needsPracticeCount).toBe(2);
    expect(mistakesAfterExam.summary.wrongCount).toBe(1);
    expect(mistakesAfterExam.summary.unattemptedCount).toBe(1);
    expect(mistakesAfterExam.summary.incorrectNeedsPracticeCount).toBe(1);
    expect(mistakesAfterExam.summary.unattemptedNeedsPracticeCount).toBe(1);

    // Targeted retry for 'wrong' only must exclude 'unattempted' (st-q2)
    const wrongOnlyDrill = await createStudyToolPracticeAttempt(
      env.DB,
      userA,
      "mistakes",
      { missReason: "wrong" }
    );
    expect(wrongOnlyDrill.questionCount).toBe(1);
    const loadedWrongOnly = await getAttemptWithQuestions(
      env.DB,
      userA,
      wrongOnlyDrill.attemptId
    );
    expect(loadedWrongOnly?.questions[0]?.source_question_id).toBe("st-q1");
    await discardAttempt(env.DB, userA, wrongOnlyDrill.attemptId);

    const itemQ1 = mistakesAfterExam.items.find((i) => i.questionId === "st-q1")!;
    const itemQ2 = mistakesAfterExam.items.find((i) => i.questionId === "st-q2")!;
    expect(itemQ1.missType).toBe("wrong");
    expect(itemQ1.lastWrongSelectedOption).toBe(1);
    expect(itemQ1.wrongCount).toBe(1);
    expect(itemQ2.missType).toBe("unattempted");
    expect(itemQ2.lastWrongSelectedOption).toBeNull();
    expect(itemQ2.wrongCount).toBe(1);

    // 2. Discarded attempt must NOT write to Mistake Notebook
    const discardedPractice = await createOfficialAttempt(
      env.DB,
      userA,
      pubExamId,
      "practice"
    );
    await discardAttempt(env.DB, userA, discardedPractice.attemptId);
    const afterDiscard = await listUserMistakeItems(env.DB, userA);
    expect(afterDiscard.items.find((i) => i.questionId === "st-q1")!.wrongCount).toBe(1);

    // 3. Retry Mistake Notebook in Practice Mode:
    // - Answer st-q1 correctly (2) via checkPracticeQuestion -> transitions to 'improved', wrong_count stays 1
    // - Answer st-q2 wrongly (4 != 3) via checkPracticeQuestion -> stays 'needs_practice', wrong_count becomes 2
    const retry = await createStudyToolPracticeAttempt(
      env.DB,
      userA,
      "mistakes"
    );
    expect(retry.questionCount).toBe(2);
    const loadedRetry = await getAttemptWithQuestions(
      env.DB,
      userA,
      retry.attemptId
    );
    const retryQ1 = loadedRetry!.questions.find(
      (q) => q.source_question_id === "st-q1"
    )!;
    const retryQ2 = loadedRetry!.questions.find(
      (q) => q.source_question_id === "st-q2"
    )!;

    await checkPracticeQuestion(
      env.DB,
      userA,
      retry.attemptId,
      retryQ1.attempt_question_id,
      2,
      1
    );
    // Duplicate checkPracticeQuestion call must NOT double-record
    await checkPracticeQuestion(
      env.DB,
      userA,
      retry.attemptId,
      retryQ1.attempt_question_id,
      2,
      2
    );

    await checkPracticeQuestion(
      env.DB,
      userA,
      retry.attemptId,
      retryQ2.attempt_question_id,
      4,
      1
    );

    // Submitting the retry must NOT double-count already practice-checked questions
    await submitAttempt(env.DB, userA, retry.attemptId);

    const afterRetry = await listUserMistakeItems(env.DB, userA);
    expect(afterRetry.summary.improvedCount).toBe(1);
    expect(afterRetry.summary.needsPracticeCount).toBe(1);

    const updatedQ1 = afterRetry.items.find((i) => i.questionId === "st-q1")!;
    const updatedQ2 = afterRetry.items.find((i) => i.questionId === "st-q2")!;
    expect(updatedQ1.status).toBe("improved");
    expect(updatedQ1.wrongCount).toBe(1); // Historical error frequency preserved
    expect(updatedQ1.lastCorrectAt).not.toBeNull();

    expect(updatedQ2.status).toBe("needs_practice");
    expect(updatedQ2.wrongCount).toBe(2);
    expect(updatedQ2.missType).toBe("wrong");
    expect(updatedQ2.lastWrongSelectedOption).toBe(4);
  });
});
