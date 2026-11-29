import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Reads E2E_TEST_EMAIL and E2E_TEST_PASSWORD from .env.local / .env automatically.
function loadLocalEnv(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const filename of [".env", ".env.local"]) {
    const filePath = path.join(process.cwd(), filename);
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
const QA_BASE_URL = "https://qa.mpsc.ai";
const TEST_EMAIL = process.env.E2E_TEST_EMAIL ?? fileEnv.E2E_TEST_EMAIL;
const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD ?? fileEnv.E2E_TEST_PASSWORD;

test.use({ baseURL: QA_BASE_URL });

// Run serially so tests sharing the same QA user never collide on active attempts.
test.describe.configure({ mode: "serial" });

/* ---------- Modular Reusable Helpers ---------- */

async function signInAsQaUser(page: Page) {
  await test.step("Sign in as QA user", async () => {
    await page.goto("/auth/login?next=/prep/previous-papers", {
      waitUntil: "domcontentloaded",
    });
    await page.getByRole("tab", { name: "Password" }).click();
    await page.getByLabel("Email Address").fill(TEST_EMAIL!);
    await page.getByLabel("Password").fill(TEST_PASSWORD!);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/prep\/previous-papers/, { timeout: 15000 });
  });
}

async function openFirstPublishedPaper(page: Page) {
  await test.step("Open first published paper", async () => {
    const firstPaperLink = page.locator('a[href^="/prep/group-"]').first();
    await expect(
      firstPaperLink,
      "Expected at least one published paper on qa.mpsc.ai/prep/previous-papers"
    ).toBeVisible({ timeout: 15000 });
    await firstPaperLink.click();
    await expect(page).toHaveURL(/\/prep\/group-/);
  });
}

// Re-runnable launcher: starts fresh if clean, or discards & restarts if a prior run left an active attempt.
async function startOrRestartMode(page: Page, mode: "exam" | "practice") {
  const isExam = mode === "exam";
  const startLabel = isExam ? /start exam mode/i : /start practice mode/i;
  const resumeLabel = isExam ? /resume exam/i : /resume practice/i;

  await test.step(`Launch fresh ${mode} attempt`, async () => {
    const resumeLink = page.getByRole("link", { name: resumeLabel });

    if (await resumeLink.isVisible().catch(() => false)) {
      // Scope strictly to the immediate button row next to this mode's Resume link
      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /start over/i });
      await startOverBtn.click();
      await page
        .getByRole("button", { name: /discard & start fresh/i })
        .click();
    } else {
      await page.getByRole("button", { name: startLabel }).click();
    }

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+$/, {
      timeout: 15000,
    });
  });
}

// Verifies question stem and options render cleanly and are interactive.
async function verifyQuestionAndOptionsVisible(page: Page) {
  await test.step("Verify question text and selectable options render", async () => {
    await expect(page.getByText(/Q\.1\//)).toBeVisible();
    const radios = page.getByRole("radio");
    const count = await radios.count();
    expect(count, "Question should render at least 2 options").toBeGreaterThanOrEqual(2);
    await expect(radios.first()).toBeEnabled();
  });
}

async function submitAndVerifyResult(page: Page) {
  await test.step("Submit attempt and verify Result & Review screen", async () => {
    await page.getByRole("button", { name: /^submit$/i }).click();
    await page.getByRole("button", { name: /confirm & submit/i }).click();

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+\/result$/, {
      timeout: 15000,
    });
    await expect(page.getByText("Net Score")).toBeVisible();
    await expect(page.getByText("Accuracy")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /question review/i })
    ).toBeVisible();
  });
}

/* ---------- Smoke Test Suite ---------- */

test.describe("Attempt Engine — Re-Runnable QA Smoke Suite", () => {
  test.beforeEach(() => {
    test.skip(
      !TEST_EMAIL || !TEST_PASSWORD,
      "Add E2E_TEST_EMAIL and E2E_TEST_PASSWORD to .env.local to run QA smoke tests."
    );
  });

  // Smoke Test 1: Exam Mode end-to-end (render, click, D1 autosave, hard reload, pause/resume, submit, result).
  test("Exam Mode: render, answer, D1 reload persistence, pause/resume, submit & result", async ({
    page,
  }) => {
    await signInAsQaUser(page);
    await openFirstPublishedPaper(page);
    await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page);

    await test.step("Select option, mark for review, and wait for D1 PATCH", async () => {
      const saveResponsePromise = page.waitForResponse(
        (res) =>
          res.url().includes("/api/prep/attempts/") &&
          res.url().endsWith("/answers") &&
          res.request().method() === "PATCH" &&
          res.status() === 200
      );

      const firstOption = page.getByRole("radio").first();
      await firstOption.click();
      await expect(firstOption).toHaveAttribute("aria-checked", "true");

      await page
        .getByRole("button", { name: /mark for review|review/i })
        .first()
        .click();

      await saveResponsePromise;
      await expect(page.getByText("Saved")).toBeVisible();
    });

    await test.step("Hard reload and confirm answer persisted in D1", async () => {
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(page.getByRole("radio").first()).toHaveAttribute(
        "aria-checked",
        "true"
      );
    });

    await test.step("Pause hides questions and Resume restores them", async () => {
      await page.getByRole("button", { name: /^pause$/i }).first().click();
      await expect(
        page.getByRole("heading", { name: /exam paused/i })
      ).toBeVisible();
      await page.getByRole("button", { name: /resume exam/i }).click();
      await expect(page.getByRole("radio").first()).toBeVisible();
    });

    await submitAndVerifyResult(page);
  });

  // Smoke Test 2: Practice Mode end-to-end (render, click, instant Check Answer feedback, submit, result).
  test("Practice Mode: render, instant Check Answer feedback, submit & result", async ({
    page,
  }) => {
    await signInAsQaUser(page);
    await openFirstPublishedPaper(page);
    await startOrRestartMode(page, "practice");
    await verifyQuestionAndOptionsVisible(page);

    await test.step("Select option and verify instant Practice feedback", async () => {
      await page.getByRole("radio").first().click();
      await page.getByRole("button", { name: /check answer/i }).click();
      await expect(
        page.getByRole("status").filter({ hasText: /correct!|incorrect/i })
      ).toBeVisible({ timeout: 10000 });
    });

    await submitAndVerifyResult(page);
  });
});