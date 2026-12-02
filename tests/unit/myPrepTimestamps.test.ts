import { describe, expect, it } from "vitest";
import { formatAttemptTimestampIST } from "@/features/prep/components/MyPreparationView";

describe("formatAttemptTimestampIST", () => {
  // Reference "now": 2026-12-03T10:00:00Z -> 2026-12-03 3:30 PM IST
  const nowMs = Date.parse("2026-12-03T10:00:00Z");

  it("formats same-day IST timestamps as 'Today, h:mm AM/PM'", () => {
    // 2026-12-03 08:45:00 UTC == 2026-12-03 2:15 PM IST
    expect(formatAttemptTimestampIST("2026-12-03 08:45:00", nowMs)).toBe(
      "Today, 2:15 PM"
    );
  });

  it("formats same-year earlier-day IST timestamps as 'D Mon, h:mm AM/PM'", () => {
    // 2026-11-28 08:45:00 UTC == 2026-11-28 2:15 PM IST
    expect(formatAttemptTimestampIST("2026-11-28 08:45:00", nowMs)).toBe(
      "28 Nov, 2:15 PM"
    );
  });

  it("formats previous-year IST timestamps as 'D Mon YYYY, h:mm AM/PM'", () => {
    // 2025-12-03 08:45:00 UTC == 2025-12-03 2:15 PM IST
    expect(formatAttemptTimestampIST("2025-12-03 08:45:00", nowMs)).toBe(
      "3 Dec 2025, 2:15 PM"
    );
  });

  it("handles UTC-to-IST midnight rollover accurately", () => {
    // 2026-12-02 20:00:00 UTC == 2026-12-03 1:30 AM IST (same IST day as nowMs!)
    expect(formatAttemptTimestampIST("2026-12-02 20:00:00", nowMs)).toBe(
      "Today, 1:30 AM"
    );
  });
});
