import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  discardAttempt,
  getAttemptWithQuestions,
} from "@/features/prep/repositories/attemptRepository";
import {
  createCustomPracticeAttempt,
  CustomPracticeError,
  getCustomPracticeMetadata,
  listActiveCustomAttempts,
  MAX_ACTIVE_CUSTOM_ATTEMPTS,
} from "@/features/prep/repositories/customPracticeRepository";

describe("customPracticeRepository (Step 6B)", () => {
  const userA = "cp-user-a";
  const userB = "cp-user-b";
  const pubExamId = "cp-pub-2099";
  const draftExamId = "cp-draft-2098";
  const pubYear = 2099;
  const draftYear = 2098;

  async function seedCustomPool() {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES
        (?, 'Custom Pub 2099', 'group_c', 'prelims', ?, 'GS', 60, 1, 0.25, ?, 'published'),
        (?, 'Custom Draft 2098', 'group_c', 'prelims', ?, 'GS', 60, 1, 0.25, ?, 'draft')`
    )
      .bind(pubExamId, pubYear, pubExamId, draftExamId, draftYear, draftExamId)
      .run();

    // Seed 5 Polity (active), 5 History (active), 2 Science (active), 1 Science (canceled), 1 Draft Polity
    const rows = [
      ["cp-p1", pubExamId, 1, "Polity", 0],
      ["cp-p2", pubExamId, 2, "Polity", 0],
      ["cp-p3", pubExamId, 3, "Polity", 0],
      ["cp-p4", pubExamId, 4, "Polity", 0],
      ["cp-p5", pubExamId, 5, "Polity", 0],
      ["cp-h1", pubExamId, 6, "History", 0],
      ["cp-h2", pubExamId, 7, "History", 0],
      ["cp-h3", pubExamId, 8, "History", 0],
      ["cp-h4", pubExamId, 9, "History", 0],
      ["cp-h5", pubExamId, 10, "History", 0],
      ["cp-s1", pubExamId, 11, "Science", 0],
      ["cp-s2", pubExamId, 12, "Science", 0],
      ["cp-s-canceled", pubExamId, 13, "Science", 1],
      ["cp-draft-1", draftExamId, 1, "Polity", 0],
    ] as const;

    for (const [id, examId, qNo, subject, isCanceled] of rows) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO pyq_questions (
          id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
        ) VALUES (?, ?, ?, ?, '{"question":"प्र","options":["अ","ब","क","ड"]}', '{"question":"Q","options":["A","B","C","D"]}', ?, ?)`
      )
        .bind(id, examId, qNo, subject, isCanceled ? null : 2, isCanceled)
        .run();
    }
  }

  it("excludes draft/canceled questions, never leaks correct_option in meta, allocates via water-filling, and samples unseen-first", async () => {
    await seedCustomPool();

    const metaBefore = await getCustomPracticeMetadata(env.DB, userA);
    expect(metaBefore.years).not.toContain(draftYear);
    expect(JSON.stringify(metaBefore)).not.toContain("correct_option");

    const scienceCell = metaBefore.cells.find(
      (c) => c.examYear === pubYear && c.subject === "Science"
    );
    expect(scienceCell?.eligibleCount).toBe(2); // Canceled question excluded
    expect(scienceCell?.unseenCount).toBe(2);

    // Request 10 across Polity (5), History (5), Science (2) -> Science caps at 2; Polity & History spill to 4 each
    const first = await createCustomPracticeAttempt(
      env.DB,
      userA,
      {
        examCode: "group_c",
        stage: "prelims",
        years: [pubYear],
        subjects: ["Polity", "History", "Science"],
        requestedCount: 10,
        language: "mr",
      },
      () => 0.42
    );

    expect(first.allocation.hasShortfallSpillover).toBe(true);
    expect(first.allocation.perSubject).toEqual([
      { subject: "History", available: 5, allocated: 4, isCapped: false },
      { subject: "Polity", available: 5, allocated: 4, isCapped: false },
      { subject: "Science", available: 2, allocated: 2, isCapped: true },
    ]);

    const loaded = await getAttemptWithQuestions(env.DB, userA, first.attemptId);
    expect(loaded?.attempt.attempt_kind).toBe("custom_practice");
    expect(loaded?.attempt.mode).toBe("practice");
    expect(loaded?.attempt.source_exam_id).toBeNull();
    expect(loaded?.attempt.duration_seconds).toBeNull();
    expect(loaded?.attempt.deadline_at).toBeNull();
    expect(loaded?.questions).toHaveLength(10);
    expect(loaded?.questions.some((q) => q.source_question_id === "cp-s-canceled")).toBe(
      false
    );

    // Verify snapshot immutability: mutating source pyq_questions does not mutate attempt snapshot
    await env.DB.prepare(
      `UPDATE pyq_questions SET correct_option = 4 WHERE id = 'cp-s1'`
    ).run();
    const afterMutation = await getAttemptWithQuestions(
      env.DB,
      userA,
      first.attemptId
    );
    const snapS1 = afterMutation?.questions.find(
      (q) => q.source_question_id === "cp-s1"
    );
    expect(snapS1?.correct_option).toBe(2);

    // Unseen-first check: 4 of 5 Polity questions were seen in `first`; requesting 1 Polity must pick the remaining 1 unseen question!
    const seenPolityIds = new Set(
      loaded!.questions
        .filter((q) => q.subject === "Polity")
        .map((q) => q.source_question_id)
    );
    const unseenPolityOnly = await createCustomPracticeAttempt(env.DB, userA, {
      years: [pubYear],
      subjects: ["Polity"],
      requestedCount: 1,
    });
    const loadedPolity1 = await getAttemptWithQuestions(
      env.DB,
      userA,
      unseenPolityOnly.attemptId
    );
    expect(seenPolityIds.has(loadedPolity1!.questions[0]!.source_question_id)).toBe(
      false
    );
  });

  it("enforces 4-attempt cap with 409/CUSTOM_ATTEMPT_CAP_REACHED, discard unblocking, restart, and autoDiscardOldest", async () => {
    await seedCustomPool();

    const createdIds: string[] = [];
    for (let i = 0; i < MAX_ACTIVE_CUSTOM_ATTEMPTS; i++) {
      const res = await createCustomPracticeAttempt(env.DB, userB, {
        years: [pubYear],
        subjects: ["Polity"],
        requestedCount: 2,
      });
      createdIds.push(res.attemptId);
    }

    expect(await listActiveCustomAttempts(env.DB, userB)).toHaveLength(4);

    // 5th attempt without autoDiscardOldest or replaceAttemptId must throw cap error
    await expect(
      createCustomPracticeAttempt(env.DB, userB, {
        years: [pubYear],
        subjects: ["Polity"],
        requestedCount: 2,
      })
    ).rejects.toMatchObject({ code: "CUSTOM_ATTEMPT_CAP_REACHED" });

    // autoDiscardOldest discards createdIds[0] and creates a new 4th active session
    const fifth = await createCustomPracticeAttempt(env.DB, userB, {
      years: [pubYear],
      subjects: ["Polity"],
      requestedCount: 2,
      autoDiscardOldest: true,
    });
    expect(fifth.discardedAttemptId).toBe(createdIds[0]);
    const oldestAfter = await getAttemptWithQuestions(env.DB, userB, createdIds[0]!);
    expect(oldestAfter?.attempt.status).toBe("discarded");
    expect(await listActiveCustomAttempts(env.DB, userB)).toHaveLength(4);

    // Restarting createdIds[1] via replaceAttemptId keeps count at 4
    const restarted = await createCustomPracticeAttempt(env.DB, userB, {
      years: [pubYear],
      subjects: ["Polity"],
      requestedCount: 2,
      replaceAttemptId: createdIds[1],
    });
    expect(restarted.discardedAttemptId).toBe(createdIds[1]);
    expect(await listActiveCustomAttempts(env.DB, userB)).toHaveLength(4);

    // Manual discard unblocks creating another attempt cleanly
    expect(await discardAttempt(env.DB, userB, createdIds[2]!)).toBe(true);
    expect(await listActiveCustomAttempts(env.DB, userB)).toHaveLength(3);

    const sixth = await createCustomPracticeAttempt(env.DB, userB, {
      years: [pubYear],
      subjects: ["History"],
      requestedCount: 2,
    });
    expect(sixth.discardedAttemptId).toBeNull();
    expect(await listActiveCustomAttempts(env.DB, userB)).toHaveLength(4);

    // Invalid count rejection
    await expect(
      createCustomPracticeAttempt(env.DB, userB, {
        years: [pubYear],
        subjects: ["Science"],
        requestedCount: 5,
        autoDiscardOldest: true,
      })
    ).rejects.toBeInstanceOf(CustomPracticeError);
  });
});
