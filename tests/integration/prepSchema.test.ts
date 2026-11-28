import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { queryFirst } from "@/lib/cloudflare/d1";

async function seedExamAndQuestion(examId: string, questionId: string, qNo = 1) {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO pyq_exams (
      id, title, exam_code, stage, exam_year, subject_paper, slug, publication_status
    ) VALUES (?, ?, 'group_c', 'prelims', 2018, 'General Studies', ?, 'published')`
  )
    .bind(examId, `Test Exam ${examId}`, examId)
    .run();

  await env.DB.prepare(
    `INSERT OR IGNORE INTO pyq_questions (
      id, exam_id, q_no, subject, marks_positive, marks_negative,
      marathi_json, english_json, correct_option, is_canceled
    ) VALUES (?, ?, ?, 'Polity', 1.0, 0.25, '{"question":"प्र","options":["अ","ब"]}', '{"question":"Q","options":["A","B"]}', 1, 0)`
  )
    .bind(questionId, examId, qNo)
    .run();
}

describe("MPSC Prep D1 schema constraints", () => {
  it("enforces unique (exam_id, q_no) on pyq_questions", async () => {
    await seedExamAndQuestion("exam-uq-1", "q-uq-1", 1);

    await expect(
      env.DB.prepare(
        `INSERT INTO pyq_questions (
          id, exam_id, q_no, subject, marathi_json, english_json, correct_option
        ) VALUES ('q-uq-dup', 'exam-uq-1', 1, 'Polity', '{}', '{}', 1)`
      ).run()
    ).rejects.toThrow(/UNIQUE/i);
  });

  it("enforces one unfinished official-paper attempt per user/exam/mode without blocking other modes or custom practice", async () => {
    await seedExamAndQuestion("exam-att-1", "q-att-1", 1);

    // First active official exam attempt succeeds
    await env.DB.prepare(
      `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, source_exam_id, status)
       VALUES ('att-1', 'user-1', 'official_paper', 'exam', 'exam-att-1', 'in_progress')`
    ).run();

    // Second active/paused official exam attempt for same user/exam/mode fails
    await expect(
      env.DB.prepare(
        `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, source_exam_id, status)
         VALUES ('att-2', 'user-1', 'official_paper', 'exam', 'exam-att-1', 'paused')`
      ).run()
    ).rejects.toThrow(/UNIQUE/i);

    // Same user/exam in 'practice' mode succeeds
    await env.DB.prepare(
      `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, source_exam_id, status)
       VALUES ('att-3', 'user-1', 'official_paper', 'practice', 'exam-att-1', 'in_progress')`
    ).run();

    // Multiple unfinished custom_practice attempts succeed
    await env.DB.prepare(
      `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, status)
       VALUES ('att-c1', 'user-1', 'custom_practice', 'practice', 'in_progress')`
    ).run();
    await env.DB.prepare(
      `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, status)
       VALUES ('att-c2', 'user-1', 'custom_practice', 'practice', 'in_progress')`
    ).run();

    // Submitting att-1 allows starting a new official exam attempt
    await env.DB.prepare(
      `UPDATE prep_attempts SET status = 'submitted' WHERE id = 'att-1'`
    ).run();

    await env.DB.prepare(
      `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, source_exam_id, status)
       VALUES ('att-4', 'user-1', 'official_paper', 'exam', 'exam-att-1', 'in_progress')`
    ).run();
  });

  it("keeps prep_attempt_questions snapshot immutable when pyq_questions changes", async () => {
    await seedExamAndQuestion("exam-snap-1", "q-snap-1", 1);

    await env.DB.prepare(
      `INSERT INTO prep_attempts (id, user_id, attempt_kind, mode, source_exam_id, status)
       VALUES ('att-snap-1', 'user-snap', 'official_paper', 'exam', 'exam-snap-1', 'submitted')`
    ).run();

    await env.DB.prepare(
      `INSERT INTO prep_attempt_questions (
        id, attempt_id, source_question_id, source_exam_id, original_q_no, display_order,
        subject, marks_positive, marks_negative, marathi_json, english_json, correct_option, is_canceled
      ) VALUES (
        'aq-1', 'att-snap-1', 'q-snap-1', 'exam-snap-1', 1, 1,
        'Polity', 1.0, 0.25, '{"question":"प्र"}', '{"question":"Q"}', 1, 0
      )`
    ).run();

    // Mutate live question bank
    await env.DB.prepare(
      `UPDATE pyq_questions SET correct_option = 3, marks_positive = 2.0 WHERE id = 'q-snap-1'`
    ).run();

    // Snapshot retains original values
    const snap = await queryFirst<{ correct_option: number; marks_positive: number }>(
      env.DB,
      `SELECT correct_option, marks_positive FROM prep_attempt_questions WHERE id = 'aq-1'`
    );
    expect(snap).toEqual({ correct_option: 1, marks_positive: 1.0 });
  });

  it("enforces unique (user_id, question_id) on prep_bookmarks", async () => {
    await seedExamAndQuestion("exam-bm-1", "q-bm-1", 1);

    await env.DB.prepare(
      `INSERT INTO prep_bookmarks (id, user_id, question_id) VALUES ('bm-1', 'user-bm', 'q-bm-1')`
    ).run();

    await expect(
      env.DB.prepare(
        `INSERT INTO prep_bookmarks (id, user_id, question_id) VALUES ('bm-2', 'user-bm', 'q-bm-1')`
      ).run()
    ).rejects.toThrow(/UNIQUE/i);
  });
});