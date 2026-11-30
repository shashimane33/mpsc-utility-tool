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
  submitAndVerifyResult,
  verifyQuestionAndOptionsVisible,
  waitAndClick,
} from "./helpers/qaAttemptHelpers";

/**
 * Mobile-First Attempt Engine QA E2E Suite
 *
 * Designed for Playwright mobile projects:
 *   - mobile-standard (390x844, Pixel 7) — uses E2E_TEST2_EMAIL / E2E_TEST2_PASSWORD
 *   - mobile-narrow   (360x800, Pixel 7) — uses E2E_TEST3_EMAIL / E2E_TEST3_PASSWORD (or falls back to E2E_TEST2_*)
 *
 * Credentials:
 *   Reads E2E_TEST2_EMAIL / E2E_TEST2_PASSWORD (or E2E_MOBILE_TEST_*) from .env / .env.local / .env.qa,
 *   falling back to E2E_TEST_EMAIL / E2E_TEST_PASSWORD if unset. Using a separate account for mobile
 *   allows desktop-chromium and mobile-standard to run in parallel with zero active-attempt collisions.
 *
 * Parallel Desktop + Mobile run (PowerShell):
 *   $env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa";
 *   npx playwright test e2e/prep-attempt-happy-flow.spec.ts e2e/prep-attempt-mobile.spec.ts --project=desktop-chromium --project=mobile-standard --workers=2
 */
const config = loadQaTestConfig();

function getMobileCreds(viewportWidth?: number) {
  if (viewportWidth && viewportWidth <= 375) {
    return {
      email: config.narrowMobileEmail,
      password: config.narrowMobilePassword,
    };
  }
  return {
    email: config.mobileEmail,
    password: config.mobilePassword,
  };
}

test.use({ baseURL: config.baseUrl });

// Run serially per project so tests sharing the mobile QA user never collide on active attempts.
test.describe.configure({ mode: "serial" });

test.describe("Attempt Engine — Mobile Viewport QA Suite @regression", () => {
  test.beforeEach(({ viewport }) => {
    test.setTimeout(60_000);
    test.skip(
      !viewport || viewport.width >= 1024,
      "Mobile-only Attempt Engine suite (runs on mobile-standard 390x844 and mobile-narrow 360x800)."
    );
    const creds = getMobileCreds(viewport?.width);
    test.skip(
      !creds.email || !creds.password,
      "Set E2E_TEST2_EMAIL/E2E_TEST2_PASSWORD or E2E_TEST_EMAIL/E2E_TEST_PASSWORD to run mobile QA tests."
    );
  });

  /**
   * Mobile Test 1: Exam Mode Sticky Bottom Bar, Slide-Over Palette Drawer, Pause/Resume & Zero Overflow.
   * Verifies:
   *  - Desktop sidebar & desktop action bar stay hidden on mobile (<1024px)
   *  - Sticky mobile bottom bar ("Prev", "Review"/"Marked", "Pause", "Next →") works end-to-end
   *  - Mobile "Palette" slide-over drawer opens, dismisses via "Close", and jumps between questions
   *  - D1 reload persistence retains selected option & Marked for Review badge
   *  - Zero horizontal overflow across login, catalogue, paper detail, runner, drawer, paused view & result
   */
  test("Mobile Exam Mode: sticky bottom bar, palette drawer, D1 persistence, pause/resume & zero overflow", async ({
    page,
  }) => {
    const creds = getMobileCreds(page.viewportSize()?.width);
    await signInAsQaUser(page, creds.email!, creds.password!);
    await assertNoHorizontalOverflow(page, "mobile /prep/previous-papers");

    await openFirstPublishedPaper(page, config.baseUrl);
    await assertNoHorizontalOverflow(page, "mobile paper detail page");

    await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);
    await assertNoHorizontalOverflow(page, "mobile Exam Mode Q.1");

    await test.step("Verify mobile sticky bar & Palette button are visible while desktop controls are hidden", async () => {
      await expect(
        page.getByRole("button", { name: /^Palette$/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(page.getByRole("button", { name: /^Prev$/i })).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      await expect(
        page.getByRole("button", { name: /^Next/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      // Desktop-only action bar buttons must stay hidden on mobile viewports
      await expect(
        page.getByRole("button", { name: /^Clear Response$/i })
      ).toBeHidden();
    });

    await test.step("Select Option 2, tap mobile Review button, and confirm D1 PATCH autosave", async () => {
      const secondOption = page.getByRole("radiogroup").getByRole("radio").nth(1);
      const mobileReviewBtn = page
        .locator("button:visible")
        .filter({ hasText: /^Review$/i })
        .first();

      await performAutosavedAction(page, async () => {
        await waitAndClick(secondOption);
        await expect(secondOption).toHaveAttribute("aria-checked", "true");
        await waitAndClick(mobileReviewBtn);
      });

      await expect(
        page.locator("button:visible").filter({ hasText: /^Marked$/i }).first()
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(
        page.getByText("Marked for Review", { exact: true })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    });

    await test.step("Open mobile Palette slide-over drawer, test Close, then jump Q.1 -> Q.2 -> Q.1", async () => {
      const paletteTrigger = page.getByRole("button", { name: /^Palette$/i });
      await waitAndClick(paletteTrigger);

      const drawer = page.getByRole("dialog", {
        name: "Question palette drawer",
      });
      await drawer.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      await assertNoHorizontalOverflow(page, "mobile palette drawer open");

      // Verify Close button dismisses drawer cleanly
      await waitAndClick(drawer.getByRole("button", { name: /^Close$/i }));
      await expect(drawer).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      // Re-open drawer and jump to Question 2
      await waitAndClick(paletteTrigger);
      await drawer.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      const drawerNav = drawer.getByRole("navigation", {
        name: "Question palette",
      });
      await waitAndClick(drawerNav.getByRole("button", { name: /^Question 2,/ }));

      await expect(drawer).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await verifyQuestionAndOptionsVisible(page, 2);

      // Jump back to Question 1 via mobile Prev button
      await waitAndClick(page.getByRole("button", { name: /^Prev$/i }));
      await verifyQuestionAndOptionsVisible(page, 1);
    });

    await test.step("Hard reload and verify Option 2 + Marked for Review persisted in D1", async () => {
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

    await test.step("Tap mobile Pause button, verify Exam Paused view, and Resume Exam", async () => {
      const mobilePauseBtn = page
        .locator("button:visible")
        .filter({ hasText: /^Pause$/i })
        .first();
      await waitAndClick(mobilePauseBtn);

      await expect(
        page.getByRole("heading", { name: /Exam Paused/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await assertNoHorizontalOverflow(page, "mobile Exam Paused view");

      await waitAndClick(page.getByRole("button", { name: /^Resume Exam$/i }));
      await verifyQuestionAndOptionsVisible(page, 1);
    });

    await submitAndVerifyResult(page);
    await assertNoHorizontalOverflow(page, "mobile Exam Mode /result");
  });

  /**
   * Mobile Test 2: Practice Mode Instant Check, Language Toggle & Result Review Filters.
   * Verifies Practice Mode has no Pause button on mobile bottom bar, Check Answer enables
   * after option selection, locks controls after feedback, and Result filters fit mobile width.
   */
  test("Mobile Practice Mode: language toggle, Check Answer feedback, submit & zero overflow", async ({
    page,
  }) => {
    const creds = getMobileCreds(page.viewportSize()?.width);
    await signInAsQaUser(page, creds.email!, creds.password!);
    await openFirstPublishedPaper(page, config.baseUrl);
    await startOrRestartMode(page, "practice");
    await verifyQuestionAndOptionsVisible(page, 1);
    await assertNoHorizontalOverflow(page, "mobile Practice Mode Q.1");

    await test.step("Verify no Pause button in Practice Mode and toggle EN / मराठी", async () => {
      await expect(
        page.locator("button:visible").filter({ hasText: /^Pause$/i })
      ).toHaveCount(0);

      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await waitAndClick(
        page.getByRole("button", { name: "मराठी", exact: true })
      );
    });

    await test.step("Select Option 1, run Check Answer, and verify locked state + feedback", async () => {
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
      await expect(firstOption).toBeDisabled({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
    });

    await submitAndVerifyResult(page);
    await assertNoHorizontalOverflow(page, "mobile Practice Mode /result");

    await test.step("Verify Result Review filter pills work cleanly on mobile", async () => {
      await waitAndClick(
        page.getByRole("button", { name: "Unanswered", exact: true })
      );
      await expect(
        page.getByRole("heading", { name: /Question Review \(\d+\)/i })
      ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await waitAndClick(page.getByRole("button", { name: "All", exact: true }));
      await assertNoHorizontalOverflow(page, "mobile Result Review filtered");
    });
  });

  /**
   * Mobile Test 3: Paper Detail Resume & Start Over Modal on Narrow Mobile Viewports.
   * Ensures Resume Exam → and Start Over buttons + confirmation dialog fit cleanly on 360px/390px
   * screens, Cancel preserves the attempt, and Discard & Start Fresh creates a clean new attempt.
   */
  test("Mobile Paper Detail: Resume Exam & Start Over confirmation modal without overflow", async ({
    page,
  }) => {
    const creds = getMobileCreds(page.viewportSize()?.width);
    await signInAsQaUser(page, creds.email!, creds.password!);
    const paperPath = await openFirstPublishedPaper(page, config.baseUrl);
    const originalAttemptUrl = await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Answer Q1 and return to paper detail page", async () => {
      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await performAutosavedAction(page, async () => {
        await waitAndClick(firstOption);
      });
      await page.goto(paperPath, { waitUntil: "load" });
      await assertNoHorizontalOverflow(page, "mobile paper detail with Resume");
    });

    await test.step("Verify Cancel keeps original Resume Exam href", async () => {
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
      await assertNoHorizontalOverflow(page, "mobile Start Over modal");

      await waitAndClick(modal.getByRole("button", { name: /^Cancel$/i }));
      await expect(modal).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(resumeLink).toHaveAttribute("href", originalHref!);
    });

    await test.step("Verify Discard & Start Fresh creates a clean new attempt", async () => {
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
