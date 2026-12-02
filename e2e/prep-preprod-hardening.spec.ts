import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  DEFAULT_ELEMENT_TIMEOUT,
  DEFAULT_NETWORK_TIMEOUT,
  loadQaTestConfig,
  openFirstPublishedPaper,
  performAutosavedAction,
  signInAsQaUser,
  startOrRestartMode,
  verifyQuestionAndOptionsVisible,
  waitAndClick,
} from "./helpers/qaAttemptHelpers";

const config = loadQaTestConfig();
test.use({ baseURL: config.baseUrl });
test.describe.configure({ mode: "serial" });

function parseMmSs(text: string): number {
  const m = text.trim().match(/^(\d+):(\d{2})$/);
  if (!m) return -1;
  return Number(m[1]) * 60 + Number(m[2]);
}

test.describe("Step 10 — Pre-Prod Hardening, Auto-Pause & Catalogue Smoke @regression", () => {
  test.beforeEach(({ viewport }) => {
    test.setTimeout(90_000);
    test.skip(
      !config.baseUrl.includes("qa.mpsc.ai") &&
        process.env.E2E_RUN_QA !== "1",
      "Authenticated pre-prod QA hardening tests target https://qa.mpsc.ai (or set E2E_RUN_QA=1)."
    );
    test.skip(
      !viewport || viewport.width < 1024,
      "Runs on desktop-chromium to avoid concurrent QA user collisions."
    );
    test.skip(
      !config.email || !config.password,
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD in .env.qa."
    );
  });

  test("Auto-Pause (>5s away) freezes timer with solid scrim, Resume Test preserves clock & answers, and Discard cleans up @regression", async ({
    page,
  }) => {
    await signInAsQaUser(page, config.email!, config.password!);
    const paperPath = await openFirstPublishedPaper(page, config.baseUrl);
    await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    // Answer Q1 and wait for debounced autosave
    const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
    await performAutosavedAction(page, async () => {
      await waitAndClick(firstOption);
    });

    const timerLocator = page.getByLabel("Time remaining");
    await expect(timerLocator).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    const beforePauseText = await timerLocator.innerText();
    const beforePauseSeconds = parseMmSs(beforePauseText);
    expect(beforePauseSeconds).toBeGreaterThan(60);

    // Simulate switching tab away for > 5 seconds
    await page.evaluate(() => {
      let hidden = true;
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => hidden,
      });
      (window as unknown as { __setMockHidden?: (v: boolean) => void }).__setMockHidden = (
        v: boolean
      ) => {
        hidden = v;
      };
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await page.waitForTimeout(5_300);

    await page.evaluate(() => {
      (window as unknown as { __setMockHidden?: (v: boolean) => void }).__setMockHidden?.(
        false
      );
      document.dispatchEvent(new Event("visibilitychange"));
    });

    // Verify "Test Paused" overlay with solid scrim (no backdrop-blur)
    const pauseDialog = page.getByRole("dialog", { name: "Test Paused" });
    await expect(pauseDialog).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    const dialogClass = (await pauseDialog.getAttribute("class")) ?? "";
    expect(dialogClass).toContain("bg-slate-900/65");
    expect(dialogClass).not.toContain("backdrop-blur");

    await expect(
      pauseDialog.getByText(
        "You were away for a moment. Your timer and answers are safely saved."
      )
    ).toBeVisible();

    // Resume Test -> sends clamped remainingSeconds and restores live state
    const resumeBtn = pauseDialog.getByRole("button", { name: /^Resume Test$/i });
    const resumePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/prep/attempts/") &&
        res.url().endsWith("/pause") &&
        res.request().method() === "POST" &&
        res.status() === 200,
      { timeout: DEFAULT_NETWORK_TIMEOUT }
    );
    await waitAndClick(resumeBtn);
    await resumePromise;

    await expect(pauseDialog).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    await expect(firstOption).toHaveAttribute("aria-checked", "true");

    const afterResumeSeconds = parseMmSs(await timerLocator.innerText());
    // Frozen timer should not have lost the 5+ seconds spent away
    expect(beforePauseSeconds - afterResumeSeconds).toBeLessThanOrEqual(2);

    // Discard Attempt cleanly from Exit Test modal
    await waitAndClick(page.getByRole("button", { name: /^Exit Test$/i }));
    const leaveDialog = page.getByRole("dialog", { name: "Leave Live Exam?" });
    await expect(leaveDialog).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    await waitAndClick(
      leaveDialog.getByRole("button", { name: /^Discard Attempt$/i })
    );

    await expect(page).toHaveURL(/\/prep$/, {
      timeout: DEFAULT_NETWORK_TIMEOUT,
    });

    // Confirm paper detail no longer offers Resume Exam
    await page.goto(paperPath, { waitUntil: "load" });
    await expect(
      page.getByRole("button", { name: /Start Exam Mode/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
  });

  test("All 5 published Group C papers render in /prep/previous-papers and diagram images load cleanly @smoke", async ({
    page,
  }) => {
    await signInAsQaUser(page, config.email!, config.password!);
    await page.goto("/prep/previous-papers", { waitUntil: "load" });
    await assertNoHorizontalOverflow(page, "/prep/previous-papers");

    for (const year of ["2018", "2021", "2022", "2024", "2025"]) {
      await expect(page.getByText(new RegExp(year)).first()).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
    }

    // Verify guest sample diagram or paper diagram images load without error
    await page.goto("/prep/sample", { waitUntil: "load" });
    const sampleImgs = page.locator('img[src*="/images/questions/"]');
    const imgCount = await sampleImgs.count();
    for (let i = 0; i < imgCount; i++) {
      const loaded = await sampleImgs
        .nth(i)
        .evaluate(
          (el) =>
            el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0
        );
      expect(loaded).toBe(true);
    }
  });
});
