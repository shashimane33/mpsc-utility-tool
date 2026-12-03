import path from "node:path";
import type {
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from "@playwright/test/reporter";

interface SkippedEntry {
  project: string;
  location: string;
  title: string;
  reasons: string[];
}

/**
 * Prints a concise summary of skipped tests and their `test.skip(...)` reasons
 * at the end of the Playwright terminal output.
 */
class SkipReasonReporter implements Reporter {
  private readonly skipped: SkippedEntry[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.status !== "skipped") return;

    const project = test.parent?.project()?.name ?? "default";
    const relFile = path.relative(process.cwd(), test.location.file);
    const location = `${relFile}:${test.location.line}`;
    const title = test.titlePath().slice(3).join(" › ") || test.title;

    const rawReasons = [...test.annotations, ...result.annotations]
      .filter((a) => a.type === "skip" && a.description)
      .map((a) => a.description!.trim());
    const reasons = Array.from(new Set(rawReasons));

    this.skipped.push({ project, location, title, reasons });
  }

  onEnd(_result: FullResult): void {
    if (this.skipped.length === 0) return;

    console.log(`\nSkipped tests (${this.skipped.length}) — reasons:`);
    for (const entry of this.skipped) {
      const reasonText =
        entry.reasons.length > 0
          ? entry.reasons.join("; ")
          : "No skip reason provided";
      console.log(
        `  - [${entry.project}] ${entry.location} › ${entry.title}\n    Reason: ${reasonText}`
      );
    }
    console.log("");
  }
}

export default SkipReasonReporter;
