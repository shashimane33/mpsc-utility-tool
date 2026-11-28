import { describe, expect, it } from "vitest";
import { validatePyqQuestion, type PyqQuestionRow } from "@/features/prep/domain/pyqValidation";

const baseRow: PyqQuestionRow = {
  id: "q-1",
  exam_id: "mpsc-group-c-prelims-2018",
  q_no: 1,
  subject: "Polity",
  has_image: 0,
  image_url: null,
  marathi_json: JSON.stringify({ question: "प्रश्न १", options: ["अ", "ब", "क", "ड"] }),
  english_json: JSON.stringify({ question: "Question 1", options: ["A", "B", "C", "D"] }),
  correct_option: 2,
  is_canceled: 0,
};

describe("validatePyqQuestion", () => {
  it("passes a valid text MCQ", () => {
    expect(validatePyqQuestion(baseRow)).toEqual([]);
  });

  it("allows NULL correct_option on cancelled questions", () => {
    expect(
      validatePyqQuestion({ ...baseRow, is_canceled: 1, correct_option: null })
    ).toEqual([]);
  });

  it("treats options: [null] as 4 selectable image choices", () => {
    const imgRow: PyqQuestionRow = {
      ...baseRow,
      has_image: 1,
      image_url: "/pyq/2018/q10.png",
      marathi_json: JSON.stringify({ question: "आकृती पहा", options: [null] }),
      english_json: JSON.stringify({ question: "See figure", options: [null] }),
      correct_option: 4,
    };
    expect(validatePyqQuestion(imgRow, () => true)).toEqual([]);
    expect(validatePyqQuestion({ ...imgRow, correct_option: 5 }, () => true)).toHaveLength(1);
  });

  it("rejects invalid JSON, out-of-range answer keys, and missing image assets", () => {
    const broken: PyqQuestionRow = {
      ...baseRow,
      has_image: 1,
      image_url: "/pyq/missing.png",
      marathi_json: "{bad json",
      correct_option: 0,
    };
    const issues = validatePyqQuestion(broken, () => false);
    expect(issues.map((i) => i.field)).toEqual(
      expect.arrayContaining(["marathi_json", "correct_option", "image_url"])
    );
  });
});