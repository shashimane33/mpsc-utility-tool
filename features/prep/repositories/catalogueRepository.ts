import { queryAll, queryFirst, type D1DatabaseLike } from "@/lib/cloudflare/d1";
import { toDbCode } from "@/features/prep/domain/slugs";

export interface PublishedExamSummary {
  id: string;
  title: string;
  exam_code: string;
  stage: string;
  exam_year: number;
  question_paper_code: string | null;
  advt_no: string | null;
  conducted_date: string | null;
  subject_paper: string;
  total_questions: number;
  duration_minutes: number;
  marks_positive_default: number;
  marks_negative_default: number;
  slug: string;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  updated_at: string | null;
}

export interface GroupStageSummary {
  exam_code: string;
  stage: string;
  paper_count: number;
  min_year: number;
  max_year: number;
}

export interface PaperSubjectBreakdown {
  subject: string;
  total_questions: number;
  active_questions: number;
  canceled_questions: number;
}

export interface PublishedExamDetail {
  exam: PublishedExamSummary;
  subjects: PaperSubjectBreakdown[];
  actual_question_count: number;
  canceled_question_count: number;
}

const EXAM_SELECT_COLUMNS = `
  id, title, exam_code, stage, exam_year, question_paper_code,
  advt_no, conducted_date, subject_paper, total_questions,
  duration_minutes, marks_positive_default, marks_negative_default,
  slug, seo_title, seo_description, published_at, updated_at
`;

export async function listPublishedExams(
  db: D1DatabaseLike
): Promise<PublishedExamSummary[]> {
  return queryAll<PublishedExamSummary>(
    db,
    `SELECT ${EXAM_SELECT_COLUMNS}
     FROM pyq_exams
     WHERE publication_status = 'published'
       AND slug IS NOT NULL
     ORDER BY exam_year DESC, exam_code ASC, id ASC`
  );
}

export async function listPublishedGroupStages(
  db: D1DatabaseLike
): Promise<GroupStageSummary[]> {
  return queryAll<GroupStageSummary>(
    db,
    `SELECT
       exam_code,
       stage,
       COUNT(*) AS paper_count,
       MIN(exam_year) AS min_year,
       MAX(exam_year) AS max_year
     FROM pyq_exams
     WHERE publication_status = 'published'
       AND slug IS NOT NULL
     GROUP BY exam_code, stage
     ORDER BY exam_code ASC, stage ASC`
  );
}

export async function listPublishedExamsByGroupStage(
  db: D1DatabaseLike,
  groupSegment: string,
  stageSegment: string
): Promise<PublishedExamSummary[]> {
  const examCode = toDbCode(groupSegment);
  const stage = toDbCode(stageSegment);

  return queryAll<PublishedExamSummary>(
    db,
    `SELECT ${EXAM_SELECT_COLUMNS}
     FROM pyq_exams
     WHERE publication_status = 'published'
       AND slug IS NOT NULL
       AND exam_code = ?
       AND stage = ?
     ORDER BY exam_year DESC, id ASC`,
    [examCode, stage]
  );
}

export async function getPublishedExamDetail(
  db: D1DatabaseLike,
  groupSegment: string,
  stageSegment: string,
  examYear: number,
  slug: string
): Promise<PublishedExamDetail | null> {
  if (!Number.isInteger(examYear) || examYear < 1900 || examYear > 2100) {
    return null;
  }

  const examCode = toDbCode(groupSegment);
  const stage = toDbCode(stageSegment);

  const exam = await queryFirst<PublishedExamSummary>(
    db,
    `SELECT ${EXAM_SELECT_COLUMNS}
     FROM pyq_exams
     WHERE publication_status = 'published'
       AND exam_code = ?
       AND stage = ?
       AND exam_year = ?
       AND slug = ?
     LIMIT 1`,
    [examCode, stage, examYear, slug]
  );

  if (!exam) {
    return null;
  }

  const subjects = await queryAll<PaperSubjectBreakdown>(
    db,
    `SELECT
       subject,
       COUNT(*) AS total_questions,
       SUM(CASE WHEN is_canceled = 0 THEN 1 ELSE 0 END) AS active_questions,
       SUM(CASE WHEN is_canceled = 1 THEN 1 ELSE 0 END) AS canceled_questions
     FROM pyq_questions
     WHERE exam_id = ?
     GROUP BY subject
     ORDER BY total_questions DESC, subject ASC`,
    [exam.id]
  );

  const actual_question_count = subjects.reduce((sum, s) => sum + s.total_questions, 0);
  const canceled_question_count = subjects.reduce((sum, s) => sum + s.canceled_questions, 0);

  return {
    exam,
    subjects,
    actual_question_count,
    canceled_question_count,
  };
}