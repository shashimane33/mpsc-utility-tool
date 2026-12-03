import { describe, expect, it } from "vitest";
import {
  buildGroupStagePath,
  buildPaperPath,
  getExamGroupLabel,
  getStageLabel,
  toDbCode,
  toUrlSegment,
} from "@/features/prep/domain/slugs";

describe("prep URL slug helpers", () => {
  it("normalizes between DB underscore codes and URL hyphen segments", () => {
    expect(toUrlSegment("group_c")).toBe("group-c");
    expect(toDbCode("group-c")).toBe("group_c");
    expect(toDbCode("Group-B")).toBe("group_b");
  });

  it("builds canonical group/stage and paper paths", () => {
    expect(buildGroupStagePath("group_c", "prelims")).toBe("/prep/group-c/prelims");
    expect(
      buildPaperPath("group_c", "prelims", 2018, "mpsc-group-c-prelims-2018")
    ).toBe("/prep/group-c/prelims/2018/mpsc-group-c-prelims-2018");
  });

  it("provides bilingual labels and safe fallback for future exam codes", () => {
    expect(getExamGroupLabel("group_c").en).toBe("Combined Group C");
    expect(getStageLabel("prelims").mr).toBe("पूर्व परीक्षा");
    expect(getExamGroupLabel("technical_services").en).toBe("Technical Services");
  });
});