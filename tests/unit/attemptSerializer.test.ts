import { describe, expect, it } from "vitest";
import { serializeAttemptResponse } from "@/features/prep/server/attemptSerializer";
import type {
  AttemptQuestionWithAnswerRow,
  AttemptRow,
} from "@/features/prep/repositories/attemptRepository";

function makeAttempt(overrides: Partial<AttemptRow>): AttemptRow {
  return {
    id: "att-1",
    user_id: "u-1",
    attempt_kind: "official_paper",
    mode: "exam",
    source_exam_id: "exam-1",
    status: "in_progress",
    language: "mr",
    duration_seconds: 3600,
    started_at: "2026-11-30 00:00:00",
    deadline_at: "2026-11-30 01:00:00",
    paused_at: null,
    paused_remaining_seconds: null,
    submitted_at: null,
    active_time_seconds: 0,
    total_questions: 2,
    scored_questions: 2,
    canceled_questions: 0,
    answered_count: 0,
    correct_count: 0,
    incorrect_count: 0,
    unanswered_count: 2,
    marks_obtained: null,
    marks_maximum: null,
    accuracy_percent: null,
    subject_summary_json: null,
    config_snapshot_json: null,
    version: 1,
    created_at: "2026-11-30 00:00:00",
    updated_at: "2026-11-30 00:00:00",
    ...overrides,
  };
}

function makeQuestion(
  overrides: Partial<AttemptQuestionWithAnswerRow>
): AttemptQuestionWithAnswerRow {
  return {
    attempt_question_id: "aq-1",
    attempt_id: "att-1",
    source_question_id: "q-1",
    source_exam_id: "exam-1",
    original_q_no: 1,
    display_order: 1,
    subject: "Polity",
    topic: null,
    marks_positive: 1,
    marks_negative: 0.25,
    has_image: 0,
    image_url: null,
    image_description: null,
    marathi_json: '{"question":"प्र1","options":["अ","ब","क","ड"]}',
    english_json: '{"question":"Q1","options":["A","B","C","D"]}',
    correct_option: 2,
    is_canceled: 0,
    selected_option: null,
    is_visited: 1,
    first_visited_at: null,
    is_marked_for_review: 0,
    is_practice_submitted: 0,
    client_revision: 0,
    ...overrides,
  };
}

describe("serializeAttemptResponse answer-key redaction", () => {
  it("never leaks correctOption or explanation fields during an active Exam Mode attempt", () => {
    const res = serializeAttemptResponse(
      makeAttempt({ mode: "exam", status: "in_progress" }),
      [
        makeQuestion({
          correct_option: 2,
          is_practice_submitted: 1,
          explanation_mar: "मराठी स्पष्टीकरण",
          explanation_en: "English explanation",
          explanation_image_url: "/images/explanations/test/q1.png",
          explanation_image_alt: "Diagram",
        }),
      ]
    );
    expect(res.questions[0].correctOption).toBeNull();
    expect("explanationMar" in res.questions[0]).toBe(false);
    expect("explanationEn" in res.questions[0]).toBe(false);
    expect("explanationImageUrl" in res.questions[0]).toBe(false);
    expect("explanationImageAlt" in res.questions[0]).toBe(false);
  });

  it("reveals correctOption and explanations in Practice Mode only for checked questions", () => {
    const res = serializeAttemptResponse(
      makeAttempt({ mode: "practice", status: "in_progress" }),
      [
        makeQuestion({
          attempt_question_id: "aq-1",
          correct_option: 2,
          is_practice_submitted: 0,
          explanation_en: "Hidden until checked",
        }),
        makeQuestion({
          attempt_question_id: "aq-2",
          correct_option: 3,
          is_practice_submitted: 1,
          explanation_en: "Shown after check",
          explanation_mar: "तपासल्यानंतर दिसणारे स्पष्टीकरण",
        }),
      ]
    );
    expect(res.questions[0].correctOption).toBeNull();
    expect("explanationEn" in res.questions[0]).toBe(false);
    expect(res.questions[1].correctOption).toBe(3);
    expect(res.questions[1].explanationEn).toBe("Shown after check");
    expect(res.questions[1].explanationMar).toBe("तपासल्यानंतर दिसणारे स्पष्टीकरण");
  });

  it("reveals all correctOptions and explanations after submission", () => {
    const res = serializeAttemptResponse(
      makeAttempt({ mode: "exam", status: "submitted" }),
      [
        makeQuestion({
          correct_option: 2,
          is_practice_submitted: 0,
          explanation_en: "Post-submit explanation",
        }),
      ]
    );
    expect(res.questions[0].correctOption).toBe(2);
    expect(res.questions[0].explanationEn).toBe("Post-submit explanation");
  });

  it("preserves preamble and matchPairs through serialization", () => {
    const res = serializeAttemptResponse(
      makeAttempt({ mode: "exam", status: "in_progress" }),
      [
        makeQuestion({
          marathi_json: JSON.stringify({
            preamble: "सूचना वाचा",
            question: "जोड्या लावा",
            match_pairs: [
              {
                left_label: "अ",
                left_text: "नदी",
                right_label: "I",
                right_text: "उपनदी",
              },
            ],
            options: ["1", "2", "3", "4"],
          }),
          english_json: JSON.stringify({
            preamble: "Read instructions",
            question: "Match pairs",
            match_pairs: [
              {
                left_label: "a",
                left_text: "River",
                right_label: "I",
                right_text: "Tributary",
              },
            ],
            options: ["1", "2", "3", "4"],
          }),
        }),
      ]
    );
    expect(res.questions[0].marathi.preamble).toBe("सूचना वाचा");
    expect(res.questions[0].english.preamble).toBe("Read instructions");
    expect(res.questions[0].marathi.matchPairs).toHaveLength(1);
    expect(res.questions[0].english.matchPairs?.[0].leftText).toBe("River");
  });
});