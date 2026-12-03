/**
 * Authenticated Phase 6 QA End-to-End Verification Suite.
 *
 * Run against https://qa.mpsc.ai once Phase 6 (Steps 6A + 6B + 6C) is deployed to `qa`:
 *   PowerShell:
 *     $env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa"; npx playwright test e2e/prep-phase6-qa.spec.ts --project=desktop-chromium --workers=1
 *     $env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa"; npx playwright test e2e/prep-phase6-qa.spec.ts --project=mobile-standard --workers=1
 */
import { expect, test } from "@playwright/test";
import {
  DEFAULT_ELEMENT_TIMEOUT,
  DEFAULT_NETWORK_TIMEOUT,
  loadQaTestConfig,
  openFirstPublishedPaper,
  signInAsQaUser,
  startOrRestartMode,
  submitAndVerifyResult,
  verifyQuestionAndOptionsVisible,
  waitAndClick,
} from "./helpers/qaAttemptHelpers";

const config = loadQaTestConfig();
test.use({ baseURL: config.baseUrl });
test.describe.configure({ mode: "serial" });

test.describe("Phase 6 Authenticated QA Suite (6A + 6B + 6C)", () => {
  test.beforeEach(({ viewport }) => {
    test.setTimeout(90_000);
    test.skip(
      !config.baseUrl.includes("qa.mpsc.ai") &&
        process.env.E2E_RUN_PHASE6_QA !== "1",
      "Phase 6 authenticated QA suite targets https://qa.mpsc.ai (or set E2E_RUN_PHASE6_QA=1)."
    );
    test.skip(
      !config.email || !config.password,
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD in .env.qa to run authenticated QA tests."
    );
    // Avoid user collision if desktop and mobile are invoked concurrently without E2E_TEST2_EMAIL
    if (viewport && viewport.width < 1024 && !config.mobileEmail) {
      test.skip(true, "Missing mobile QA account credentials.");
    }
  });

  test("6A: Logged-in Sign Out button has zero right-edge clipping across desktop & mobile @smoke", async ({
    page,
    viewport,
  }) => {
    const email =
      viewport && viewport.width < 1024 ? config.mobileEmail! : config.email!;
    const password =
      viewport && viewport.width < 1024
        ? config.mobilePassword!
        : config.password!;

    await signInAsQaUser(page, email, password);
    await page.goto("/prep", { waitUntil: "load" });

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);

    if (viewport && viewport.width >= 1024) {
      const accountMenuBtn = page
        .locator('header button[aria-label^="Account menu"]')
        .first();
      await expect(accountMenuBtn).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      const triggerBox = await accountMenuBtn.boundingBox();
      expect(triggerBox).not.toBeNull();
      expect(triggerBox!.x).toBeGreaterThanOrEqual(0);
      expect(triggerBox!.x + triggerBox!.width).toBeLessThanOrEqual(
        viewport.width
      );

      await waitAndClick(accountMenuBtn);
      const accountMenu = page.getByRole("menu", {
        name: "Account navigation",
      });
      await expect(accountMenu).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });

      const signOutBtn = accountMenu
        .locator('form[action="/api/auth/signout"] button')
        .first();
      await expect(signOutBtn).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
      const box = await signOutBtn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
    } else {
      const toggleBtn = page.getByRole("button", { name: "Toggle Menu" });
      await waitAndClick(toggleBtn);
      const drawer = page.locator("#mobile-navigation-drawer");
      await expect(drawer).toBeVisible();
      const signOutBtn = drawer
        .locator('form[action="/api/auth/signout"] button')
        .first();
      await expect(signOutBtn).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      const box = await signOutBtn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);
    }
  });

  test("6A + 6C: Practice bookmark toggle, Mistake Notebook Incorrect vs Unattempted tabs & My Preparation @regression", async ({
    page,
    viewport,
  }) => {
    test.skip(
      !viewport || viewport.width < 1024,
      "Full cross-module flow runs on desktop-chromium to avoid concurrent QA user collisions."
    );

    await signInAsQaUser(page, config.email!, config.password!);
    await openFirstPublishedPaper(page, config.baseUrl);
    await startOrRestartMode(page, "practice");
    await verifyQuestionAndOptionsVisible(page, 1);

    // Toggle Bookmark inside Practice Mode idempotently (guarantees bookmarked=true)
    const bookmarkBtn = page
      .getByRole("button", { name: /Bookmark/i })
      .first();
    const wasPressed =
      (await bookmarkBtn.getAttribute("aria-pressed")) === "true";
    await waitAndClick(bookmarkBtn);
    await expect(bookmarkBtn).toHaveAttribute(
      "aria-pressed",
      wasPressed ? "false" : "true",
      { timeout: DEFAULT_ELEMENT_TIMEOUT }
    );
    if (wasPressed) {
      await waitAndClick(bookmarkBtn);
      await expect(bookmarkBtn).toHaveAttribute("aria-pressed", "true", {
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });
    }

    // Check Q1 answer and submit so Mistake Notebook + My Preparation update
    const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
    await waitAndClick(firstOption);
    const checkBtn = page.getByRole("button", { name: /^Check Answer$/i });
    await waitAndClick(checkBtn);
    await expect(
      page.getByRole("status").filter({ hasText: /Correct!|Incorrect/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

    await submitAndVerifyResult(page);

    // Verify /prep/bookmarks
    await page.goto("/prep/bookmarks", { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: /Saved Bookmarks/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    await expect(
      page.getByRole("button", { name: /Practice Bookmarked/i })
    ).toBeVisible();

    // Verify /prep/mistakes 2-section split (Incorrect vs Unattempted)
    await page.goto("/prep/mistakes", { waitUntil: "load" });
    await expect(
      page.getByRole("tab", { name: /Incorrect/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    const unattemptedTab = page.getByRole("tab", { name: /Unattempted/i });
    await expect(unattemptedTab).toBeVisible();
    await waitAndClick(unattemptedTab);
    await expect(unattemptedTab).toHaveAttribute("aria-selected", "true");

    // Verify /prep/my-preparation
    await page.goto("/prep/my-preparation", { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: /My Preparation/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    await expect(page.getByText(/Subject Mastery/i)).toBeVisible();
  });

  test("6B: Custom PYQ Practice builder zero-roundtrip preview, launch & discard @regression", async ({
    page,
    viewport,
  }) => {
    test.skip(
      !viewport || viewport.width < 1024,
      "Custom Practice flow runs on desktop-chromium."
    );

    await signInAsQaUser(page, config.email!, config.password!);
    await page.goto("/prep/custom-practice", { waitUntil: "load" });
    await expect(
      page.getByRole("heading", { name: /Custom PYQ Practice Builder/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

    // Select 10 questions preset and launch Practice session
    await waitAndClick(page.getByRole("button", { name: "10", exact: true }));
    const startBtn = page.getByRole("button", {
      name: /Start Practice \(10 Qs\)|Review 4 Active Sessions & Start/i,
    });
    await waitAndClick(startBtn);

    // If at 4/4 active cap, verify transparent cap modal & Discard Oldest & Start New
    const capModal = page.getByRole("dialog");
    if (await capModal.isVisible().catch(() => false)) {
      await waitAndClick(
        capModal.getByRole("button", { name: /Discard Oldest & Start New/i })
      );
    }

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+$/, {
      timeout: DEFAULT_NETWORK_TIMEOUT,
    });
    await verifyQuestionAndOptionsVisible(page, 1);
  });
});
