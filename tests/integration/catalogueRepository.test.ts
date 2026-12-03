import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import {
  getPublishedExamDetail,
  listPublishedExams,
  listPublishedExamsByGroupStage,
  listPublishedGroupStages,
} from "@/features/prep/repositories/catalogueRepository";

describe("catalogueRepository", () => {
  it("returns only published exams and excludes draft/archived papers", async () => {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper, slug, publication_status
      ) VALUES
        ('cat-pub-2018', 'Group C Prelims 2018', 'group_c', 'prelims', 2018, 'GS', 'cat-pub-2018', 'published'),
        ('cat-draft-2019', 'Group C Prelims 2019', 'group_c', 'prelims', 2019, 'GS', 'cat-draft-2019', 'draft'),
        ('cat-arch-2017', 'Group C Prelims 2017', 'group_c', 'prelims', 2017, 'GS', 'cat-arch-2017', 'archived')`
    ).run();

    const all = await listPublishedExams(env.DB);
    const ids = all.map((e) => e.id);
    expect(ids).toContain("cat-pub-2018");
    expect(ids).not.toContain("cat-draft-2019");
    expect(ids).not.toContain("cat-arch-2017");

    const groups = await listPublishedGroupStages(env.DB);
    expect(groups.some((g) => g.exam_code === "group_c" && g.stage === "prelims")).toBe(true);

    const byGroup = await listPublishedExamsByGroupStage(env.DB, "group-c", "prelims");
    expect(byGroup.some((e) => e.id === "cat-pub-2018")).toBe(true);
    expect(byGroup.some((e) => e.id === "cat-draft-2019")).toBe(false);
  });

  it("returns subject and canceled counts for published paper detail and null for draft/unknown", async () => {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_questions (
        id, exam_id, q_no, subject, marathi_json, english_json, correct_option, is_canceled
      ) VALUES
        ('cat-q1', 'cat-pub-2018', 1, 'Polity', '{"question":"प्र1","options":["अ","ब"]}', '{"question":"Q1","options":["A","B"]}', 1, 0),
        ('cat-q2', 'cat-pub-2018', 2, 'Polity', '{"question":"प्र2","options":["अ","ब"]}', '{"question":"Q2","options":["A","B"]}', NULL, 1),
        ('cat-q3', 'cat-pub-2018', 3, 'History', '{"question":"प्र3","options":["अ","ब"]}', '{"question":"Q3","options":["A","B"]}', 2, 0)`
    ).run();

    const detail = await getPublishedExamDetail(
      env.DB,
      "group-c",
      "prelims",
      2018,
      "cat-pub-2018"
    );

    expect(detail).not.toBeNull();
    expect(detail?.actual_question_count).toBe(3);
    expect(detail?.canceled_question_count).toBe(1);
    expect(detail?.subjects).toEqual([
      { subject: "Polity", total_questions: 2, active_questions: 1, canceled_questions: 1 },
      { subject: "History", total_questions: 1, active_questions: 1, canceled_questions: 0 },
    ]);

    const draftDetail = await getPublishedExamDetail(
      env.DB,
      "group-c",
      "prelims",
      2019,
      "cat-draft-2019"
    );
    expect(draftDetail).toBeNull();
  });
});