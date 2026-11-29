import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Loads E2E credentials and optional overrides from local env files.
 * Precedence (lowest -> highest):
 *   1. .env
 *   2. .env.local
 *   3. .env.qa
 *   4. File specified by process.env.E2E_ENV_FILE (e.g. ".env.qa")
 *   5. Explicit process.env variables (E2E_TEST_EMAIL, E2E_TEST_PASSWORD, E2E_BASE_URL)
 */
function loadLocalEnv(): Record<string, string> {
  const vars: Record<string, string> = {};
  const candidates = [".env", ".env.local", ".env.qa"];
  if (process.env.E2E_ENV_FILE) {
    candidates.push(process.env.E2E_ENV_FILE);
  }

  for (const filename of candidates) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      vars[key] = val;
    }
  }
  return vars;
}

const fileEnv = loadLocalEnv();
const QA_BASE_URL =
  process.env.E2E_BASE_URL ?? fileEnv.E2E_BASE_URL ?? "https://qa.mpsc.ai";
const TEST_EMAIL = process.env.E2E_TEST_EMAIL ?? fileEnv.E2E_TEST_EMAIL;
const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD ?? fileEnv.E2E_TEST_PASSWORD;

test.use({ baseURL: QA_BASE_URL });

// Run serially so tests sharing the same QA user never collide on active attempts.
test.describe.configure({ mode: "serial" });

const ELEMENT_TIMEOUT = 15_000;

/* ---------- Modular Reusable Helpers (Hydration & Lag Safe) ---------- */

/**
 * Waits for a locator to become visible and enabled before clicking,
 * protecting against slow hydration or lagging UI renders.
 */
async function waitAndClick(locator: Locator, timeout = ELEMENT_TIMEOUT) {
  await locator.waitFor({ state: "visible", timeout });
  await expect(locator).toBeEnabled({ timeout });
  await locator.click();
}

/**
 * Signs in via the /auth/login Password tab.
 * Uses retry-until-hydrated on the Password tab so pre-hydration clicks
 * on SSR HTML never silently leave the Email OTP tab active.
 */
async function signInAsQaUser(page: Page) {
  await test.step("Sign in as QA user", async () => {
    await page.goto("/auth/login?next=/prep/previous-papers", {
      waitUntil: "load",
    });

    const passwordTab = page.getByRole("tab", { name: "Password" });
    const emailInput = page.locator("#auth-email-pass");
    const passwordInput = page.locator("#auth-password");
    const signInButton = page.getByRole("button", { name: /^Sign In$/ });

    await passwordTab.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });

    // Retry clicking the tab until React hydration handles onClick and mounts #auth-password
    await expect(async () => {
      await passwordTab.click();
      await expect(passwordTab).toHaveAttribute("aria-selected", "true", {
        timeout: 1_500,
      });
      await expect(passwordInput).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: ELEMENT_TIMEOUT });

    await emailInput.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });
    await emailInput.fill(TEST_EMAIL!);
    await passwordInput.fill(TEST_PASSWORD!);
    await waitAndClick(signInButton);

    await expect(page).toHaveURL(/\/prep\/previous-papers/, {
      timeout: 20_000,
    });
  });
}

/**
 * Navigates from /prep/previous-papers into the first published PYQ paper detail page
 * and returns its canonical pathname so later tests can revisit it directly.
 */
async function openFirstPublishedPaper(page: Page): Promise<string> {
  let paperHref = "";
  await test.step("Open first published paper", async () => {
    const firstPaperLink = page
      .getByRole("link", { name: /View Paper Details/i })
      .first();
    await expect(
      firstPaperLink,
      `Expected at least one published paper card ("View Paper Details") on ${QA_BASE_URL}/prep/previous-papers`
    ).toBeVisible({ timeout: ELEMENT_TIMEOUT });

    paperHref = (await firstPaperLink.getAttribute("href")) ?? "";
    expect(paperHref).toMatch(/^\/prep\/group-[^/]+\/[^/]+\/\d{4}\/[^/]+$/);

    await firstPaperLink.click();
    await expect(page).toHaveURL(/\/prep\/group-[^/]+\/[^/]+\/\d{4}\/[^/]+$/, {
      timeout: ELEMENT_TIMEOUT,
    });
    await expect(page.locator("h1").first()).toBeVisible({
      timeout: ELEMENT_TIMEOUT,
    });
  });
  return paperHref;
}

/**
 * Starts a fresh attempt for the given mode on the paper detail page.
 * If an unfinished attempt already exists ("Resume Exam/Practice"), opens the
 * Start Over modal and confirms "Discard & Start Fresh" so tests are idempotent.
 */
async function startOrRestartMode(
  page: Page,
  mode: "exam" | "practice"
): Promise<string> {
  const isExam = mode === "exam";
  const startLabel = isExam ? /Start Exam Mode/i : /Start Practice Mode/i;
  const resumeLabel = isExam ? /Resume Exam/i : /Resume Practice/i;

  await test.step(`Launch fresh ${mode} attempt`, async () => {
    const resumeLink = page.getByRole("link", { name: resumeLabel });
    const startButton = page.getByRole("button", { name: startLabel });

    // Wait for either the Resume link or Start button to settle in the DOM
    await expect(resumeLink.or(startButton).first()).toBeVisible({
      timeout: ELEMENT_TIMEOUT,
    });

    if (await resumeLink.isVisible()) {
      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /^Start Over$/i });
      await waitAndClick(startOverBtn);

      const modal = page.getByRole("dialog");
      await modal.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });

      const discardBtn = modal.getByRole("button", {
        name: /Discard & Start Fresh/i,
      });
      await waitAndClick(discardBtn);
    } else {
      await waitAndClick(startButton);
    }

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+$/, {
      timeout: 20_000,
    });
  });

  return page.url();
}

/**
 * Waits for AttemptRunner question header, stem, and selectable radio options.
 */
async function verifyQuestionAndOptionsVisible(
  page: Page,
  expectedQuestionNumber = 1
) {
  await test.step(`Verify Q.${expectedQuestionNumber} stem and options render`, async () => {
    await expect(
      page.getByText(new RegExp(`Q\\.${expectedQuestionNumber}/`))
    ).toBeVisible({ timeout: ELEMENT_TIMEOUT });

    const radioGroup = page.getByRole("radiogroup");
    await radioGroup.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });

    const radios = radioGroup.getByRole("radio");
    await radios.first().waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });
    const count = await radios.count();
    expect(
      count,
      "Question should render at least 2 options"
    ).toBeGreaterThanOrEqual(2);
    await expect(radios.first()).toBeEnabled({ timeout: ELEMENT_TIMEOUT });
  });
}

/**
 * Waits for a D1 autosave PATCH /answers response while clicking an answer action,
 * then asserts the header sync badge settles on "Saved".
 */
async function performAutosavedAction(
  page: Page,
  action: () => Promise<void>
) {
  const saveResponsePromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/prep/attempts/") &&
      res.url().endsWith("/answers") &&
      res.request().method() === "PATCH" &&
      res.status() === 200,
    { timeout: 20_000 }
  );

  await action();
  await saveResponsePromise;
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({
    timeout: ELEMENT_TIMEOUT,
  });
}

/**
 * Opens the Submit confirmation dialog, confirms submission, and verifies
 * the Result & Review page KPIs and Question Review heading render.
 */
async function submitAndVerifyResult(page: Page) {
  await test.step("Submit attempt and verify Result & Review screen", async () => {
    const submitBtn = page.getByRole("button", { name: /^Submit$/i });
    await waitAndClick(submitBtn);

    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });

    const confirmBtn = dialog.getByRole("button", {
      name: /Confirm & Submit/i,
    });
    await waitAndClick(confirmBtn);

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+\/result$/, {
      timeout: 20_000,
    });
    await expect(page.getByText("Net Score").first()).toBeVisible({
      timeout: ELEMENT_TIMEOUT,
    });
    await expect(page.getByText("Accuracy").first()).toBeVisible({
      timeout: ELEMENT_TIMEOUT,
    });
    await expect(
      page.getByRole("heading", { name: /Question Review/i })
    ).toBeVisible({ timeout: ELEMENT_TIMEOUT });
  });
}

/* ---------- QA Smoke & Attempt Engine E2E Suite ---------- */

test.describe("Attempt Engine — QA End-to-End Suite", () => {
  test.beforeEach(() => {
    test.setTimeout(60_000);
    test.skip(
      !TEST_EMAIL || !TEST_PASSWORD,
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD in .env.local / .env.qa (or via E2E_ENV_FILE) to run QA smoke tests."
    );
  });

  /**
   * Test 1: Exam Mode full lifecycle.
   * Covers login -> paper launch -> Clear Response -> select option -> Mark for Review ->
   * D1 PATCH autosave -> hard reload persistence -> Pause/Resume timer freeze -> Submit -> Result.
   */
  test("Exam Mode: answer, clear, mark for review, D1 reload persistence, pause/resume, submit & result", async ({
    page,
  }) => {
    await signInAsQaUser(page);
    await openFirstPublishedPaper(page);
    await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Select option, clear response, select again, and mark for review", async () => {
      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      const secondOption = page.getByRole("radiogroup").getByRole("radio").nth(1);
      const clearBtn = page.getByRole("button", { name: /^Clear Response$/i });
      const markReviewBtn = page
        .locator("button:visible")
        .filter({ hasText: /^(Mark for Review|Review)$/i })
        .first();

      await waitAndClick(firstOption);
      await expect(firstOption).toHaveAttribute("aria-checked", "true");

      await waitAndClick(clearBtn);
      await expect(firstOption).toHaveAttribute("aria-checked", "false");

      await performAutosavedAction(page, async () => {
        await waitAndClick(secondOption);
        await expect(secondOption).toHaveAttribute("aria-checked", "true");
        await waitAndClick(markReviewBtn);
      });

      await expect(
        page.getByText("Marked for Review", { exact: true })
      ).toBeVisible({
        timeout: ELEMENT_TIMEOUT,
      });
    });

    await test.step("Hard reload and confirm answer + review state persisted in D1", async () => {
      await page.reload({ waitUntil: "load" });
      await verifyQuestionAndOptionsVisible(page, 1);

      const secondOption = page.getByRole("radiogroup").getByRole("radio").nth(1);
      await expect(secondOption).toHaveAttribute("aria-checked", "true", {
        timeout: ELEMENT_TIMEOUT,
      });
      await expect(
        page.getByText("Marked for Review", { exact: true })
      ).toBeVisible({
        timeout: ELEMENT_TIMEOUT,
      });
    });

    await test.step("Pause hides questions and Resume restores them", async () => {
      const pauseBtn = page
        .locator("button:visible")
        .filter({ hasText: /^Pause$/i })
        .first();
      await waitAndClick(pauseBtn);

      await expect(
        page.getByRole("heading", { name: /Exam Paused/i })
      ).toBeVisible({ timeout: ELEMENT_TIMEOUT });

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
  test("Exam Mode: navigation, question palette jump, bilingual toggle & Resume Exam flow", async ({
    page,
  }) => {
    await signInAsQaUser(page);
    const paperPath = await openFirstPublishedPaper(page);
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
      await paletteNav.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });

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
      await expect(resumeExamLink).toBeVisible({ timeout: ELEMENT_TIMEOUT });

      await resumeExamLink.click();
      await expect(page).toHaveURL(attemptUrl, { timeout: ELEMENT_TIMEOUT });
      await verifyQuestionAndOptionsVisible(page, 1);

      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await expect(firstOption).toHaveAttribute("aria-checked", "true", {
        timeout: ELEMENT_TIMEOUT,
      });
    });

    await submitAndVerifyResult(page);
  });

  /**
   * Test 3: Practice Mode instant check & Result review filtering.
   * Verifies Check Answer is disabled until an option is chosen, locks options after checking,
   * displays instant Correct/Incorrect feedback, and validates Result Review filter pills.
   */
  test("Practice Mode: Check Answer guard, instant feedback, submit & review filters", async ({
    page,
  }) => {
    await signInAsQaUser(page);
    await openFirstPublishedPaper(page);
    await startOrRestartMode(page, "practice");
    await verifyQuestionAndOptionsVisible(page, 1);

    await test.step("Select option, verify Check Answer enables, and check instant feedback", async () => {
      const checkBtn = page.getByRole("button", { name: /^Check Answer$/i });
      await checkBtn.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });
      await expect(checkBtn).toBeDisabled();

      const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
      await waitAndClick(firstOption);
      await expect(checkBtn).toBeEnabled({ timeout: ELEMENT_TIMEOUT });

      const practiceCheckPromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/prep/attempts/") &&
          res.url().endsWith("/practice-check") &&
          res.request().method() === "POST" &&
          res.status() === 200,
        { timeout: 20_000 }
      );

      await checkBtn.click();
      await practiceCheckPromise;

      await expect(
        page.getByRole("status").filter({ hasText: /Correct!|Incorrect/i })
      ).toBeVisible({ timeout: ELEMENT_TIMEOUT });

      // Question options should lock once Practice Check has revealed the answer
      await expect(firstOption).toBeDisabled({ timeout: ELEMENT_TIMEOUT });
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
      ).toBeVisible({ timeout: ELEMENT_TIMEOUT });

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
  test("Paper Detail: Start Over modal Cancel preserves attempt and Discard starts fresh", async ({
    page,
  }) => {
    await signInAsQaUser(page);
    const paperPath = await openFirstPublishedPaper(page);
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
      await expect(resumeLink).toBeVisible({ timeout: ELEMENT_TIMEOUT });
      const originalHref = await resumeLink.getAttribute("href");

      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /^Start Over$/i });
      await waitAndClick(startOverBtn);

      const modal = page.getByRole("dialog");
      await modal.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });
      await waitAndClick(modal.getByRole("button", { name: /^Cancel$/i }));
      await expect(modal).toBeHidden({ timeout: ELEMENT_TIMEOUT });

      await expect(resumeLink).toHaveAttribute("href", originalHref!);
    });

    await test.step("Confirm Discard & Start Fresh creates a new clean attempt", async () => {
      const resumeLink = page.getByRole("link", { name: /Resume Exam/i });
      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /^Start Over$/i });
      await waitAndClick(startOverBtn);

      const modal = page.getByRole("dialog");
      await modal.waitFor({ state: "visible", timeout: ELEMENT_TIMEOUT });
      await waitAndClick(
        modal.getByRole("button", { name: /Discard & Start Fresh/i })
      );

      await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+$/, {
        timeout: 20_000,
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
