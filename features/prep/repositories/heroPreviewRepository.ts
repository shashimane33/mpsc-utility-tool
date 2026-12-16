import { queryAll, type D1DatabaseLike } from "@/lib/cloudflare/d1";
import {
  parseQuestionLangJson,
  type ParsedQuestionLang,
} from "@/features/prep/domain/questionParser";

export interface HeroPreviewQuestion {
  id: string;
  subject: string;
  examYear: number;
  examTitle: string;
  marksPositive: number;
  marksNegative: number;
  correctOption: number;
  explanation: string | null;
  explanationMar?: string | null;
  explanationEn?: string | null;
  explanationImageUrl?: string | null;
  explanationImageAlt?: string | null;
  marathi: ParsedQuestionLang;
  english: ParsedQuestionLang;
}

interface RawHeroPreviewRow {
  id: string;
  subject: string;
  marks_positive: number;
  marks_negative: number;
  marathi_json: string;
  english_json: string;
  correct_option: number;
  explanation: string | null;
  explanation_mar: string | null;
  explanation_en: string | null;
  explanation_image_url: string | null;
  explanation_image_alt: string | null;
  exam_year: number;
  title: string;
}

export async function getHeroPreviewQuestions(
  db: D1DatabaseLike
): Promise<HeroPreviewQuestion[]> {
  const rows = await queryAll<RawHeroPreviewRow>(
    db,
    `WITH eligible AS (
       SELECT
         gs.display_order,
         q.id,
         q.subject,
         q.marks_positive,
         q.marks_negative,
         q.marathi_json,
         q.english_json,
         q.correct_option,
         q.explanation,
         q.explanation_mar,
         q.explanation_en,
         q.explanation_image_url,
         q.explanation_image_alt,
         e.exam_year,
         e.title,
         ROW_NUMBER() OVER (PARTITION BY q.subject ORDER BY gs.display_order ASC) AS subj_rank
       FROM prep_guest_sample_questions gs
       INNER JOIN pyq_questions q ON q.id = gs.question_id
       INNER JOIN pyq_exams e ON e.id = q.exam_id
       WHERE e.publication_status = 'published'
         AND q.is_canceled = 0
         AND q.has_image = 0
         AND q.correct_option BETWEEN 1 AND 4
     )
     SELECT
       id,
       subject,
       marks_positive,
       marks_negative,
       marathi_json,
       english_json,
       correct_option,
       explanation,
       explanation_mar,
       explanation_en,
       explanation_image_url,
       explanation_image_alt,
       exam_year,
       title
     FROM eligible
     ORDER BY subj_rank ASC, display_order ASC
     LIMIT 5`
  );

  const previews: HeroPreviewQuestion[] = [];
  for (const row of rows) {
    const marathi = parseQuestionLangJson(row.marathi_json);
    const english = parseQuestionLangJson(row.english_json);
    if (
      marathi.isImageOptions ||
      english.isImageOptions ||
      marathi.options.length !== 4 ||
      english.options.length !== 4
    ) {
      continue;
    }

    previews.push({
      id: row.id,
      subject: row.subject,
      examYear: row.exam_year,
      examTitle: row.title,
      marksPositive: row.marks_positive,
      marksNegative: row.marks_negative,
      correctOption: row.correct_option,
      explanation: row.explanation?.trim() ? row.explanation.trim() : null,
      explanationMar: row.explanation_mar?.trim()
        ? row.explanation_mar.trim()
        : null,
      explanationEn: row.explanation_en?.trim()
        ? row.explanation_en.trim()
        : null,
      explanationImageUrl: row.explanation_image_url?.trim()
        ? row.explanation_image_url.trim()
        : null,
      explanationImageAlt: row.explanation_image_alt?.trim()
        ? row.explanation_image_alt.trim()
        : null,
      marathi,
      english,
    });
  }

  return previews;
}
