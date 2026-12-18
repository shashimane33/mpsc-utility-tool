import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getGuestSample } from "@/app/api/prep/guest-sample/route";
import { POST as scoreGuestSample } from "@/app/api/prep/guest-sample/score/route";
import { getAttemptWithQuestions } from "@/features/prep/repositories/attemptRepository";
import type { D1DatabaseLike, D1PreparedStatementLike } from "@/lib/cloudflare/d1";

const mockGetPrepDb = vi.fn();
const mockRequirePrepFeature = vi.fn();

vi.mock("@/features/prep/lib/getPrepDb", () => ({
  getPrepDb: () => mockGetPrepDb(),
}));

vi.mock("@/features/prep/server/authGuard", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/prep/server/authGuard")
  >("@/features/prep/server/authGuard");
  return {
    ...actual,
    requirePrepFeature: (...args: unknown[]) => mockRequirePrepFeature(...args),
  };
});

describe("Explanation API & query payload guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequirePrepFeature.mockResolvedValue(undefined);
  });

  it("GET /api/prep/guest-sample excludes explanation_* columns in SQL and JSON response", async () => {
    const executedSql: string[] = [];
    const db: D1DatabaseLike = {
      prepare(sql: string): D1PreparedStatementLike {
        executedSql.push(sql);
        const stmt: D1PreparedStatementLike = {
          bind: () => stmt,
          first: async () => null,
          run: async () => ({ success: true }),
          all: async <T>() =>
            ({
              success: true,
              results: [
                {
                  display_order: 1,
                  question_id: "q-2021-1",
                  q_no: 1,
                  subject: "Current Affairs",
                  topic: null,
                  marks_positive: 1,
                  marks_negative: 0.25,
                  has_image: 0,
                  image_url: null,
                  image_description: null,
                  marathi_json: '{"question":"म1","options":["1","2","3","4"]}',
                  english_json: '{"question":"E1","options":["1","2","3","4"]}',
                  is_canceled: 0,
                },
              ] as T[],
            }),
        };
        return stmt;
      },
      batch: async () => [],
    };
    mockGetPrepDb.mockResolvedValue(db);

    const res = await getGuestSample();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      questions: Array<Record<string, unknown>>;
    };

    expect(executedSql[0]).not.toContain("explanation_mar");
    expect(executedSql[0]).not.toContain("explanation_en");
    expect(executedSql[0]).not.toContain("explanation_image_url");
    expect(executedSql[0]).not.toContain("explanation_image_alt");
    expect("explanationMar" in body.questions[0]!).toBe(false);
    expect("explanationEn" in body.questions[0]!).toBe(false);
    expect("explanationImageUrl" in body.questions[0]!).toBe(false);
    expect("explanationImageAlt" in body.questions[0]!).toBe(false);
  });

  it("POST /api/prep/guest-sample/score returns explanations map after submit", async () => {
    const db: D1DatabaseLike = {
      prepare(): D1PreparedStatementLike {
        const stmt: D1PreparedStatementLike = {
          bind: () => stmt,
          first: async () => null,
          run: async () => ({ success: true }),
          all: async <T>() =>
            ({
              success: true,
              results: [
                {
                  question_id: "q-2021-93",
                  subject: "Maths & Reasoning",
                  marks_positive: 1,
                  marks_negative: 0.25,
                  correct_option: 3,
                  is_canceled: 0,
                  explanation_mar: "1. पायथागोरस प्रमेयानुसार...",
                  explanation_en: "1. By Pythagoras theorem...",
                  explanation_image_url:
                    "/images/explanations/mpsc-group-c-prelims-2021/q93.png",
                  explanation_image_alt: "Triangle CBE diagram",
                },
              ] as T[],
            }),
        };
        return stmt;
      },
      batch: async () => [],
    };
    mockGetPrepDb.mockResolvedValue(db);

    const req = new Request("https://mpsc.ai/api/prep/guest-sample/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: { "q-2021-93": 3 } }),
    });
    const res = await scoreGuestSample(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      explanations: Record<
        string,
        {
          explanationMar: string | null;
          explanationEn: string | null;
          explanationImageUrl: string | null;
          explanationImageAlt: string | null;
        }
      >;
    };

    expect(body.explanations["q-2021-93"]).toEqual({
      explanationMar: "1. पायथागोरस प्रमेयानुसार...",
      explanationEn: "1. By Pythagoras theorem...",
      explanationImageUrl:
        "/images/explanations/mpsc-group-c-prelims-2021/q93.png",
      explanationImageAlt: "Triangle CBE diagram",
    });
  });

  it("getAttemptWithQuestions excludes explanation_* columns in SQL during active Exam Mode", async () => {
    const createAttemptDb = (mode: "exam" | "practice", status: string) => {
      const executedSql: string[] = [];
      const db: D1DatabaseLike = {
        prepare(sql: string): D1PreparedStatementLike {
          executedSql.push(sql);
          const stmt: D1PreparedStatementLike = {
            bind: () => stmt,
            first: async <T>() =>
              ({
                id: "att-1",
                user_id: "user-1",
                attempt_kind: "official_paper",
                mode,
                source_exam_id: "exam-2021",
                status,
                language: "mr",
                duration_seconds: mode === "exam" ? 3600 : null,
                started_at: "2026-12-01 00:00:00",
                deadline_at: null,
                paused_at: null,
                paused_remaining_seconds: null,
                submitted_at: null,
                active_time_seconds: 0,
                total_questions: 1,
                scored_questions: 1,
                canceled_questions: 0,
                answered_count: 0,
                correct_count: 0,
                incorrect_count: 0,
                unanswered_count: 1,
                marks_obtained: null,
                marks_maximum: null,
                accuracy_percent: null,
                subject_summary_json: null,
                config_snapshot_json: null,
                version: 1,
                created_at: "2026-12-01 00:00:00",
                updated_at: "2026-12-01 00:00:00",
              }) as T,
            run: async () => ({ success: true }),
            all: async <T>() => ({ success: true, results: [] as T[] }),
          };
          return stmt;
        },
        batch: async () => [],
      };
      return { db, executedSql };
    };

    const activeExam = createAttemptDb("exam", "in_progress");
    await getAttemptWithQuestions(activeExam.db, "user-1", "att-1");
    expect(activeExam.executedSql[1]).not.toContain("explanation_mar");
    expect(activeExam.executedSql[1]).not.toContain("explanation_en");
    expect(activeExam.executedSql[1]).not.toContain("explanation_image_url");
    expect(activeExam.executedSql[1]).not.toContain("explanation_image_alt");

    const submittedExam = createAttemptDb("exam", "submitted");
    await getAttemptWithQuestions(submittedExam.db, "user-1", "att-1");
    expect(submittedExam.executedSql[1]).toContain("explanation_mar");
    expect(submittedExam.executedSql[1]).toContain("explanation_en");

    const activePractice = createAttemptDb("practice", "in_progress");
    await getAttemptWithQuestions(activePractice.db, "user-1", "att-1");
    expect(activePractice.executedSql[1]).toContain("explanation_mar");
    expect(activePractice.executedSql[1]).toContain("explanation_en");
  });
});
