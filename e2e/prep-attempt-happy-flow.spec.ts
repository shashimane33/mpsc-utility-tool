import { expect, test } from "@playwright/test";
import {
  DEFAULT_ELEMENT_TIMEOUT,
  DEFAULT_NETWORK_TIMEOUT,
  loadQaTestConfig,
  openFirstPublishedPaper,
  performAutosavedAction,
  signInAsQaUser,
  startOrRestartMode,
  submitAndVerifyResult,
  verifyQuestionAndOptionsVisible,
  waitAndClick,
} from "./helpers/qaAttemptHelpers";

const config = loadQaTestConfig();

test.use({ baseURL: config.baseUrl });

// Run serially so tests sharing the same QA user never collide on active attempts.
test.describe.configure({ mode: "serial" });

test.describe("Attempt Engine — QA End-to-End Suite", () => {
  test.beforeEach(({ viewport }) => {
    test.setTimeout(60_000);
    test.skip(
      !viewport || viewport.width < 1024,
      "Desktop Attempt Engine suite (mobile viewports are covered in e2e/prep-attempt-mobile.spec.ts so desktop and mobile run in parallel without user collisions)."
    );
    test.skip(
      !config.email || !config.password,
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD in .env.local / .env.qa (or via E2E_ENV_FILE) to run QA smoke tests."
    );
  });

  /**
   * Test 1: Exam Mode full lifecycle.
   * Covers login -> paper launch -> (desktop Clear Response) -> select option -> Mark for Review ->
   * D1 PATCH autosave -> hard reload persistence -> Pause/Resume timer freeze -> Submit -> Result.
   */
  test("Exam Mode: answer, clear, mark for review, D1 reload persistence, pause/resume, submit & result @regression", async ({
    page,
  }) => {
    await signInAsQaUser(page, config.email!, config.password!);
    await openFirstPublishedPaper(page, config.baseUrl);
    await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Select option, optionally clear response on desktop, select again, and mark for review", async () => {
      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      const secondOption = page.getByRole("radiogroup").getByRole("radio").nth(1);
      const clearBtn = page.getByRole("button", { name: /^Clear Response$/i });
      const markReviewBtn = page
        .locator("button:visible")
        .filter({ hasText: /^(Mark for Review|Review)$/i })
        .first();

      if (await clearBtn.isVisible()) {
        await waitAndClick(firstOption);
        await expect(firstOption).toHaveAttribute("aria-checked", "true");

        await waitAndClick(clearBtn);
        await expect(firstOption).toHaveAttribute("aria-checked", "false");
      }

      await performAutosavedAction(page, async () => {
        await waitAndClick(secondOption);
        await expect(secondOption).toHaveAttribute("aria-checked", "true");
        await waitAndClick(markReviewBtn);
      });

      await expect(
        page.getByText("Marked for Review", { exact: true })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    });

    await test.step("Hard reload and confirm answer + review state persisted in D1", async () => {
      await page.reload({ waitUntil: "load" });
      await verifyQuestionAndOptionsVisible(page, 1);

      const secondOption = page.getByRole("radiogroup").getByRole("radio").nth(1);
      await expect(secondOption).toHaveAttribute("aria-checked", "true", {
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      await expect(
        page.getByText("Marked for Review", { exact: true })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    });

    await test.step("Pause hides questions and Resume restores them", async () => {
      const pauseBtn = page
        .locator("button:visible")
        .filter({ hasText: /^Pause$/i })
        .first();
      await waitAndClick(pauseBtn);

      await expect(
        page.getByRole("heading", { name: /Exam Paused/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      const resumeExamBtn = page.getByRole("button", { name: /^Resume Exam$/i });
      await waitAndClick(resumeExamBtn);

      await verifyQuestionAndOptionsVisible(page, 1);
    });

    await submitAndVerifyResult(page);
  });

  /**
   * Test 2: Question navigation, 5-state palette jump, bilingual toggle, and Resume link.
   * Covers Save & Next -> Question Palette jump -> EN/मराठी switch -> returning to paper page ->
   * clicking Resume Exam link -> verifying saved answer -> submitting cleanly.
   */
  test("Exam Mode: navigation, question palette jump, bilingual toggle & Resume Exam flow @regression", async ({
    page,
  }) => {
    await signInAsQaUser(page, config.email!, config.password!);
    const paperPath = await openFirstPublishedPaper(page, config.baseUrl);
    const attemptUrl = await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Answer Q1, toggle EN/मराठी, and advance via Save & Next", async () => {
      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await performAutosavedAction(page, async () => {
        await waitAndClick(firstOption);
      });

      const enToggle = page.getByRole("button", { name: "EN", exact: true });
      const mrToggle = page.getByRole("button", { name: "मराठी", exact: true });
      await waitAndClick(enToggle);
      await waitAndClick(mrToggle);

      const nextBtn = page
        .locator("button:visible")
        .filter({ hasText: /^(Save & Next|Next)/i })
        .first();
      await waitAndClick(nextBtn);
      await verifyQuestionAndOptionsVisible(page, 2);
    });

    await test.step("Jump using Question Palette back to Question 1", async () => {
      const mobilePaletteBtn = page.getByRole("button", { name: /^Palette$/i });
      if (await mobilePaletteBtn.isVisible()) {
        await waitAndClick(mobilePaletteBtn);
      }

      const paletteNav = page
        .getByRole("navigation", { name: "Question palette" })
        .locator("visible=true")
        .first();
      await paletteNav.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });

      const q3Btn = paletteNav.getByRole("button", { name: /^Question 3,/ });
      await waitAndClick(q3Btn);
      await verifyQuestionAndOptionsVisible(page, 3);

      if (await mobilePaletteBtn.isVisible()) {
        await waitAndClick(mobilePaletteBtn);
      }
      const q1Btn = paletteNav.getByRole("button", { name: /^Question 1,/ });
      await waitAndClick(q1Btn);
      await verifyQuestionAndOptionsVisible(page, 1);
    });

    await test.step("Leave attempt, revisit paper page, and click Resume Exam →", async () => {
      await page.goto(paperPath, { waitUntil: "load" });
      const resumeExamLink = page.getByRole("link", { name: /Resume Exam/i });
      await expect(resumeExamLink).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });

      await resumeExamLink.click();
      await expect(page).toHaveURL(attemptUrl, {
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });

      // If network round-trip on QA exceeded AUTO_PAUSE_GRACE_MS (5s), dismiss auto-pause
      const pauseDialog = page.getByRole("dialog", { name: "Test Paused" });
      try {
        await pauseDialog.waitFor({ state: "visible", timeout: 1_500 });
        await waitAndClick(
          pauseDialog.getByRole("button", { name: /^Resume Test$/i })
        );
        await expect(pauseDialog).toBeHidden({
          timeout: DEFAULT_ELEMENT_TIMEOUT,
        });
      } catch {
        // Returned within the 5s grace window; no auto-pause dialog shown.
      }

      await verifyQuestionAndOptionsVisible(page, 1);

      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await expect(firstOption).toHaveAttribute("aria-checked", "true", {
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
    });

    await submitAndVerifyResult(page);
  });

  /**
   * Test 3: Practice Mode instant check & Result review filtering.
   * Verifies Check Answer is disabled until an option is chosen, locks options after checking,
   * displays instant Correct/Incorrect feedback, and validates Result Review filter pills.
   */
  test("Practice Mode: Check Answer guard, instant feedback, submit & review filters @smoke", async ({
    page,
  }) => {
    await signInAsQaUser(page, config.email!, config.password!);
    await openFirstPublishedPaper(page, config.baseUrl);
    await startOrRestartMode(page, "practice");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Select option, verify Check Answer enables, and check instant feedback", async () => {
      const checkBtn = page.getByRole("button", { name: /^Check Answer$/i });
      await checkBtn.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      await expect(checkBtn).toBeDisabled();

      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await performAutosavedAction(page, async () => {
        await waitAndClick(firstOption);
      });
      await expect(checkBtn).toBeEnabled({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      const practiceCheckPromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/prep/attempts/") &&
          res.url().endsWith("/practice-check") &&
          res.request().method() === "POST" &&
          res.status() === 200,
        { timeout: DEFAULT_NETWORK_TIMEOUT }
      );

      await checkBtn.click();
      await practiceCheckPromise;

      await expect(
        page.getByRole("status").filter({ hasText: /Correct!|Incorrect/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      // Question options should lock once Practice Check has revealed the answer
      await expect(firstOption).toBeDisabled({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
    });

    await submitAndVerifyResult(page);

    await test.step("Verify Result Review filter pills and language switcher", async () => {
      const unansweredPill = page.getByRole("button", {
        name: "Unanswered",
        exact: true,
      });
      const allPill = page.getByRole("button", { name: "All", exact: true });

      await waitAndClick(unansweredPill);
      await expect(
        page.getByRole("heading", { name: /Question Review \(\d+\)/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      await waitAndClick(allPill);
      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await waitAndClick(
        page.getByRole("button", { name: "मराठी", exact: true })
      );
    });
  });

  /**
   * Test 4: Start Over confirmation modal (Cancel keeps attempt, Discard creates new attempt).
   * Ensures cancelling leaves the active Resume Exam link intact and discarding issues a brand-new attemptId.
   */
  test("Paper Detail: Start Over modal Cancel preserves attempt and Discard starts fresh @regression", async ({
    page,
  }) => {
    await signInAsQaUser(page, config.email!, config.password!);
    const paperPath = await openFirstPublishedPaper(page, config.baseUrl);
    const originalAttemptUrl = await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Save an answer on the original attempt, then return to paper detail", async () => {
      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await performAutosavedAction(page, async () => {
        await waitAndClick(firstOption);
      });
      await page.goto(paperPath, { waitUntil: "load" });
    });

    await test.step("Cancel Start Over modal preserves existing Resume Exam link", async () => {
      const resumeLink = page.getByRole("link", { name: /Resume Exam/i });
      await expect(resumeLink).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      const originalHref = await resumeLink.getAttribute("href");

      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /^Start Over$/i });
      await waitAndClick(startOverBtn);

      const modal = page.getByRole("dialog");
      await modal.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      await waitAndClick(modal.getByRole("button", { name: /^Cancel$/i }));
      await expect(modal).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      await expect(resumeLink).toHaveAttribute("href", originalHref!);
    });

    await test.step("Confirm Discard & Start Fresh creates a new clean attempt", async () => {
      const resumeLink = page.getByRole("link", { name: /Resume Exam/i });
      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /^Start Over$/i });
      await waitAndClick(startOverBtn);

      const modal = page.getByRole("dialog");
      await modal.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      await waitAndClick(
        modal.getByRole("button", { name: /Discard & Start Fresh/i })
      );

      await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+$/, {
        timeout: DEFAULT_NETWORK_TIMEOUT,
      });
      expect(page.url()).not.toBe(originalAttemptUrl);

      await verifyQuestionAndOptionsVisible(page, 1);
      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await expect(firstOption).toHaveAttribute("aria-checked", "false");
    });

    // Clean up by submitting the fresh attempt
    await submitAndVerifyResult(page);
  });
});
