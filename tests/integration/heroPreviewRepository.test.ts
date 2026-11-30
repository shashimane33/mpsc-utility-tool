import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { getHeroPreviewQuestions } from "@/features/prep/repositories/heroPreviewRepository";

describe("heroPreviewRepository", () => {
  it("returns up to 5 non-canceled, text-only published guest sample questions across distinct subjects", async () => {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_exams (
        id, title, exam_code, stage, exam_year, subject_paper,
        duration_minutes, marks_positive_default, marks_negative_default,
        slug, publication_status
      ) VALUES
        ('hero-pub-2018', 'Hero Exam 2018', 'group_c', 'prelims', 2018, 'GS', 60, 1, 0.25, 'hero-pub-2018', 'published'),
        ('hero-draft-2019', 'Hero Draft 2019', 'group_c', 'prelims', 2019, 'GS', 60, 1, 0.25, 'hero-draft-2019', 'draft')`
    ).run();

    const subjects = ["Polity", "History", "Geography", "Economy", "Science", "Polity"];
    for (let i = 0; i < subjects.length; i += 1) {
      const qId = `hero-q-${i + 1}`;
      const isCanceled = i === 5 ? 1 : 0;
      await env.DB.prepare(
        `INSERT OR IGNORE INTO pyq_questions (
          id, exam_id, q_no, subject, has_image, marathi_json, english_json,
          correct_option, is_canceled, explanation
        ) VALUES (?, 'hero-pub-2018', ?, ?, 0, ?, ?, 2, ?, ?)`
      )
        .bind(
          qId,
          i + 1,
          subjects[i],
          JSON.stringify({ question: `म-${i + 1}`, options: ["अ", "ब", "क", "ड"] }),
          JSON.stringify({ question: `E-${i + 1}`, options: ["A", "B", "C", "D"] }),
          isCanceled,
          i === 0 ? "Sample explanation" : null
        )
        .run();

      await env.DB.prepare(
        `INSERT OR IGNORE INTO prep_guest_sample_questions (display_order, question_id)
         VALUES (?, ?)`
      )
        .bind(100 + i, qId)
        .run();
    }

    // Also add an image question and draft-exam question that must be excluded
    await env.DB.prepare(
      `INSERT OR IGNORE INTO pyq_questions (
        id, exam_id, q_no, subject, has_image, marathi_json, english_json, correct_option, is_canceled
      ) VALUES
        ('hero-q-img', 'hero-pub-2018', 20, 'CSAT', 1, '{"question":"img","options":["1","2","3","4"]}', '{"question":"img","options":["1","2","3","4"]}', 1, 0),
        ('hero-q-draft', 'hero-draft-2019', 1, 'Polity', 0, '{"question":"draft","options":["1","2","3","4"]}', '{"question":"draft","options":["1","2","3","4"]}', 1, 0)`
    ).run();

    await env.DB.prepare(
      `INSERT OR IGNORE INTO prep_guest_sample_questions (display_order, question_id)
       VALUES (90, 'hero-q-img'), (91, 'hero-q-draft')`
    ).run();

    const previews = await getHeroPreviewQuestions(env.DB);
    expect(previews).toHaveLength(5);
    expect(new Set(previews.map((p) => p.subject)).size).toBe(5);
    for (const p of previews) {
      expect(p.id).not.toBe("hero-q-img");
      expect(p.id).not.toBe("hero-q-draft");
      expect(p.correctOption).toBeGreaterThanOrEqual(1);
      expect(p.marathi.options).toHaveLength(4);
      expect(p.english.options).toHaveLength(4);
    }
    expect(previews[0]?.explanation).toBe("Sample explanation");
  });
});
