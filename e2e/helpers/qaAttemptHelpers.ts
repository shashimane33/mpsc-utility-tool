import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";

export const DEFAULT_ELEMENT_TIMEOUT = 15_000;
export const DEFAULT_NETWORK_TIMEOUT = 20_000;

export interface QaTestConfig {
  baseUrl: string;
  email: string | undefined;
  password: string | undefined;
  mobileEmail: string | undefined;
  mobilePassword: string | undefined;
  narrowMobileEmail: string | undefined;
  narrowMobilePassword: string | undefined;
}

/**
 * Loads E2E credentials and optional overrides from local env files.
 * Precedence (lowest -> highest):
 *   1. .env
 *   2. .env.local
 *   3. .env.qa
 *   4. File specified by process.env.E2E_ENV_FILE (e.g. ".env.qa")
 *   5. Explicit process.env variables (E2E_TEST_EMAIL, E2E_TEST_PASSWORD,
 *      E2E_TEST2_EMAIL, E2E_TEST2_PASSWORD, E2E_TEST3_EMAIL, E2E_TEST3_PASSWORD,
 *      E2E_MOBILE_TEST_EMAIL, E2E_MOBILE_TEST_PASSWORD, E2E_BASE_URL)
 */
export function loadQaTestConfig(): QaTestConfig {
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

  const email = process.env.E2E_TEST_EMAIL ?? vars.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD ?? vars.E2E_TEST_PASSWORD;
  const mobileEmail =
    process.env.E2E_TEST2_EMAIL ??
    vars.E2E_TEST2_EMAIL ??
    process.env.E2E_MOBILE_TEST_EMAIL ??
    vars.E2E_MOBILE_TEST_EMAIL ??
    email;
  const mobilePassword =
    process.env.E2E_TEST2_PASSWORD ??
    vars.E2E_TEST2_PASSWORD ??
    process.env.E2E_MOBILE_TEST_PASSWORD ??
    vars.E2E_MOBILE_TEST_PASSWORD ??
    password;
  const narrowMobileEmail =
    process.env.E2E_TEST3_EMAIL ?? vars.E2E_TEST3_EMAIL ?? mobileEmail;
  const narrowMobilePassword =
    process.env.E2E_TEST3_PASSWORD ?? vars.E2E_TEST3_PASSWORD ?? mobilePassword;

  return {
    baseUrl:
      process.env.E2E_BASE_URL ?? vars.E2E_BASE_URL ?? "https://qa.mpsc.ai",
    email,
    password,
    mobileEmail,
    mobilePassword,
    narrowMobileEmail,
    narrowMobilePassword,
  };
}

/**
 * Waits for a locator to become visible and enabled before clicking,
 * protecting against slow hydration or lagging UI renders.
 */
export async function waitAndClick(
  locator: Locator,
  timeout = DEFAULT_ELEMENT_TIMEOUT
) {
  await locator.waitFor({ state: "visible", timeout });
  await expect(locator).toBeEnabled({ timeout });
  await locator.click();
}

/**
 * Asserts the current page has no unintended horizontal scroll overflow
 * (especially critical on 360x800 and 390x844 mobile viewports).
 */
export async function assertNoHorizontalOverflow(
  page: Page,
  contextLabel: string
) {
  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 1;
  });
  expect(
    hasOverflow,
    `Horizontal overflow detected on ${contextLabel}`
  ).toBe(false);
}

/**
 * Signs in via the /auth/login Password tab.
 * Retries clicking the Password tab until React hydration attaches onClick
 * and mounts #auth-password so pre-hydration clicks never stick on Email OTP.
 */
export async function signInAsQaUser(
  page: Page,
  email: string,
  password: string
) {
  await test.step(`Sign in as QA user (${email})`, async () => {
    await page.goto("/auth/login?next=/prep/previous-papers", {
      waitUntil: "load",
    });

    const passwordTab = page.getByRole("tab", { name: "Password" });
    const emailInput = page.locator("#auth-email-pass");
    const passwordInput = page.locator("#auth-password");
    const signInButton = page.getByRole("button", { name: /^Sign In$/ });

    await passwordTab.waitFor({
      state: "visible",
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });

    await expect(async () => {
      await passwordTab.click();
      await expect(passwordTab).toHaveAttribute("aria-selected", "true", {
        timeout: 1_500,
      });
      await expect(passwordInput).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: DEFAULT_ELEMENT_TIMEOUT });

    await emailInput.waitFor({
      state: "visible",
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
    await emailInput.fill(email);
    await passwordInput.fill(password);
    await waitAndClick(signInButton);

    await expect(page).toHaveURL(/^https?:\/\/[^/]+\/prep\/previous-papers/, {
      timeout: DEFAULT_NETWORK_TIMEOUT,
    });
  });
}

/**
 * Navigates from /prep/previous-papers into the first published PYQ paper detail page
 * ("View Paper Details") and returns its canonical pathname.
 */
export async function openFirstPublishedPaper(
  page: Page,
  baseUrl: string
): Promise<string> {
  let paperHref = "";
  await test.step("Open first published paper", async () => {
    const firstPaperLink = page
      .getByRole("link", { name: /View Paper Details/i })
      .first();
    await expect(
      firstPaperLink,
      `Expected at least one published paper card ("View Paper Details") on ${baseUrl}/prep/previous-papers`
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

    paperHref = (await firstPaperLink.getAttribute("href")) ?? "";
    expect(paperHref).toMatch(/^\/prep\/group-[^/]+\/[^/]+\/\d{4}\/[^/]+$/);

    await firstPaperLink.click();
    await expect(page).toHaveURL(
      /\/prep\/group-[^/]+\/[^/]+\/\d{4}\/[^/]+$/,
      { timeout: DEFAULT_ELEMENT_TIMEOUT }
    );
    await expect(page.locator("h1").first()).toBeVisible({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
  });
  return paperHref;
}

/**
 * Starts a fresh attempt for the given mode on the paper detail page.
 * If an unfinished attempt already exists ("Resume Exam/Practice"), opens the
 * Start Over modal and confirms "Discard & Start Fresh" so tests are idempotent.
 */
export async function startOrRestartMode(
  page: Page,
  mode: "exam" | "practice"
): Promise<string> {
  const isExam = mode === "exam";
  const startLabel = isExam ? /Start Exam Mode/i : /Start Practice Mode/i;
  const resumeLabel = isExam ? /Resume Exam/i : /Resume Practice/i;

  await test.step(`Launch fresh ${mode} attempt`, async () => {
    const resumeLink = page.getByRole("link", { name: resumeLabel });
    const startButton = page.getByRole("button", { name: startLabel });

    await expect(resumeLink.or(startButton).first()).toBeVisible({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });

    if (await resumeLink.isVisible()) {
      const startOverBtn = resumeLink
        .locator("..")
        .getByRole("button", { name: /^Start Over$/i });
      await waitAndClick(startOverBtn);

      const modal = page.getByRole("dialog");
      await modal.waitFor({
        state: "visible",
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });

      const discardBtn = modal.getByRole("button", {
        name: /Discard & Start Fresh/i,
      });
      await waitAndClick(discardBtn);
    } else {
      await waitAndClick(startButton);
    }

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+$/, {
      timeout: DEFAULT_NETWORK_TIMEOUT,
    });
  });

  return page.url();
}

/**
 * Waits for AttemptRunner question header, stem, and selectable radio options.
 */
export async function verifyQuestionAndOptionsVisible(
  page: Page,
  expectedQuestionNumber = 1
) {
  await test.step(`Verify Q.${expectedQuestionNumber} stem and options render`, async () => {
    await expect(
      page.getByText(new RegExp(`Q\\.${expectedQuestionNumber}/`))
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

    const radioGroup = page.getByRole("radiogroup");
    await radioGroup.waitFor({
      state: "visible",
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });

    const radios = radioGroup.getByRole("radio");
    await radios
      .first()
      .waitFor({ state: "visible", timeout: DEFAULT_ELEMENT_TIMEOUT });
    const count = await radios.count();
    expect(
      count,
      "Question should render at least 2 options"
    ).toBeGreaterThanOrEqual(2);
    await expect(radios.first()).toBeEnabled({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
  });
}

/**
 * Waits for a D1 autosave PATCH /answers response while clicking an answer action,
 * then asserts the header sync badge settles on "Saved".
 */
export async function performAutosavedAction(
  page: Page,
  action: () => Promise<void>
) {
  const saveResponsePromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/prep/attempts/") &&
      res.url().endsWith("/answers") &&
      res.request().method() === "PATCH" &&
      res.status() === 200,
    { timeout: DEFAULT_NETWORK_TIMEOUT }
  );

  await action();
  await saveResponsePromise;
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({
    timeout: DEFAULT_ELEMENT_TIMEOUT,
  });
}

/**
 * Opens the Submit confirmation dialog, confirms submission, and verifies
 * the Result & Review page KPIs and Question Review heading render.
 */
export async function submitAndVerifyResult(page: Page) {
  await test.step("Submit attempt and verify Result & Review screen", async () => {
    const submitBtn = page.getByRole("button", { name: /^Submit$/i });
    await waitAndClick(submitBtn);

    const dialog = page.getByRole("dialog");
    await dialog.waitFor({
      state: "visible",
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });

    const confirmBtn = dialog.getByRole("button", {
      name: /Confirm & Submit/i,
    });
    await waitAndClick(confirmBtn);

    await expect(page).toHaveURL(/\/prep\/attempts\/[^/]+\/result$/, {
      timeout: DEFAULT_NETWORK_TIMEOUT,
    });
    await expect(page.getByText("Net Score").first()).toBeVisible({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
    await expect(page.getByText("Accuracy").first()).toBeVisible({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
    await expect(
      page.getByRole("heading", { name: /Question Review/i })
    ).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
  });
}
