import { expect, test, type Page } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  DEFAULT_ELEMENT_TIMEOUT,
  DEFAULT_NETWORK_TIMEOUT,
  loadQaTestConfig,
  signInAsQaUser,
  startOrRestartMode,
  submitAndVerifyResult,
  verifyQuestionAndOptionsVisible,
  waitAndClick,
} from "./helpers/qaAttemptHelpers";

const config = loadQaTestConfig();
const PAPER_PATH = "/prep/group-c/prelims/2018/mpsc-group-c-prelims-2018";

function getCredsForViewport(viewportWidth?: number) {
  if (viewportWidth && viewportWidth <= 375) {
    return {
      email: config.narrowMobileEmail,
      password: config.narrowMobilePassword,
    };
  }
  if (viewportWidth && viewportWidth < 1024) {
    return {
      email: config.mobileEmail,
      password: config.mobilePassword,
    };
  }
  return {
    email: config.email,
    password: config.password,
  };
}

async function dismissOnboardingIfPresent(page: Page) {
  const onboardingDialog = page.locator(
    '[role="dialog"][aria-labelledby="onboarding-modal-title"]'
  );
  try {
    await onboardingDialog.waitFor({ state: "visible", timeout: 2_500 });
    const skipBtn = onboardingDialog.getByRole("button", {
      name: /Skip for now/i,
    });
    await waitAndClick(skipBtn);
    await expect(onboardingDialog).toBeHidden({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
  } catch {
    // Onboarding modal was not shown for this account.
  }
}

async function jumpToPaletteQuestion(page: Page, qNo: number) {
  const mobilePaletteBtn = page.getByRole("button", { name: /^Palette$/i });
  if (await mobilePaletteBtn.isVisible()) {
    await waitAndClick(mobilePaletteBtn);
    const drawer = page.getByRole("dialog", {
      name: "Question palette drawer",
    });
    await drawer.waitFor({ state: "visible", timeout: DEFAULT_ELEMENT_TIMEOUT });
    const btn = drawer.getByRole("button", {
      name: new RegExp(`^Question ${qNo},`),
    });
    await btn.scrollIntoViewIfNeeded();
    await waitAndClick(btn);
    await expect(drawer).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });
  } else {
    const paletteNav = page
      .getByRole("navigation", { name: "Question palette" })
      .locator("visible=true")
      .first();
    const btn = paletteNav.getByRole("button", {
      name: new RegExp(`^Question ${qNo},`),
    });
    await btn.scrollIntoViewIfNeeded();
    await waitAndClick(btn);
  }

  await verifyQuestionAndOptionsVisible(page, qNo);
}

async function selectOptionAndCheck(page: Page, optionIndexZeroBased: number) {
  const optionBtn = page
    .getByRole("radiogroup")
    .getByRole("radio")
    .nth(optionIndexZeroBased);
  await waitAndClick(optionBtn);
  await expect(optionBtn).toHaveAttribute("aria-checked", "true");

  const checkBtn = page.getByRole("button", { name: /^Check Answer$/i });
  const checkResPromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/prep/attempts/") &&
      res.url().endsWith("/practice-check") &&
      res.request().method() === "POST" &&
      res.status() === 200,
    { timeout: DEFAULT_NETWORK_TIMEOUT }
  );

  await waitAndClick(checkBtn);
  await checkResPromise;

  await expect(page.getByRole("status").first()).toBeVisible({
    timeout: DEFAULT_ELEMENT_TIMEOUT,
  });
}

function assertNoRawFormattingLeaks(text: string, label: string) {
  expect(text, `${label} should not leak raw ** bold markers`).not.toContain("**");
  expect(text, `${label} should not leak literal \\n escapes`).not.toContain("\\n");
  expect(
    /\\(?:sqrt|frac|times|div|cdot)\b|\$\$|\$[^$\n]+\$/.test(text),
    `${label} should not leak raw LaTeX syntax`
  ).toBe(false);
}

test.use({ baseURL: config.baseUrl });
test.describe.configure({ mode: "serial" });

test.describe("Explanations — QA UI, Diagrams, Dispute Notes & Leak Guards @regression", () => {
  test.beforeEach(({ viewport }) => {
    test.setTimeout(120_000);
    test.skip(
      !config.baseUrl.includes("qa.mpsc.ai") &&
        process.env.E2E_RUN_QA !== "1",
      "Explanation QA suite targets https://qa.mpsc.ai (or set E2E_RUN_QA=1)."
    );
    const creds = getCredsForViewport(viewport?.width);
    test.skip(
      !creds.email || !creds.password,
      "Set QA test credentials in .env.qa to run explanation tests."
    );
  });

  test("Exam Mode never renders or leaks explanations while attempt is active @regression", async ({
    page,
    viewport,
  }) => {
    const creds = getCredsForViewport(viewport?.width);
    await signInAsQaUser(page, creds.email!, creds.password!);

    await page.goto(PAPER_PATH, { waitUntil: "load" });
    await dismissOnboardingIfPresent(page);
    const attemptUrl = await startOrRestartMode(page, "exam");
    const attemptId = attemptUrl.split("/").pop()!;
    await verifyQuestionAndOptionsVisible(page, 1);

    await jumpToPaletteQuestion(page, 2);
    await expect(page.getByTestId("explanation-card")).toHaveCount(0);

    const apiRes = await page.request.get(`/api/prep/attempts/${attemptId}`);
    expect(apiRes.status()).toBe(200);
    const rawPayload = await apiRes.text();
    expect(rawPayload).not.toContain("explanationEn");
    expect(rawPayload).not.toContain("explanationMar");
    expect(rawPayload).not.toContain("explanationImageUrl");
    expect(rawPayload).not.toContain("explanationImageAlt");
    expect(rawPayload).not.toContain("correctly matches all four leaders");
  });

  test("Practice & Review render formatted bullets/lists/bold, diagram zoom, Note/टीप strip, EN/MR toggle, and report modal @regression", async ({
    page,
    viewport,
  }) => {
    const creds = getCredsForViewport(viewport?.width);
    await signInAsQaUser(page, creds.email!, creds.password!);

    await page.goto(PAPER_PATH, { waitUntil: "load" });
    await dismissOnboardingIfPresent(page);
    await startOrRestartMode(page, "practice");
    await verifyQuestionAndOptionsVisible(page, 1);

    // Ensure Marathi is active initially for deterministic bilingual assertions
    await waitAndClick(page.getByRole("button", { name: "मराठी", exact: true }));

    // 1. Q2 (correct_option = 3): Formatted bullets + bold, collapsed on correct answer, EN/MR toggle, report modal
    await test.step("Verify Q2 formatted explanation, collapse on correct answer, EN/MR toggle, and report modal", async () => {
      await jumpToPaletteQuestion(page, 2);
      await expect(page.getByTestId("explanation-card")).toHaveCount(0);

      await selectOptionAndCheck(page, 2); // Option 3 is correct
      await expect(page.getByRole("status")).toContainText("Correct!");

      const cardWrapper = page.getByTestId("explanation-card");
      await expect(cardWrapper).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      const expandBtn = cardWrapper.getByRole("button", {
        name: /स्पष्टीकरण पहा|View Explanation/i,
      });
      await expect(expandBtn).toHaveAttribute("aria-expanded", "false");
      await waitAndClick(expandBtn);

      const expandedSection = page.locator('section[data-testid="explanation-card"]');
      await expect(expandedSection).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(expandedSection).toContainText("स्पष्टीकरण");
      await expect(expandedSection).toContainText("दीनबंधू मित्र");
      expect(await expandedSection.locator("ul li").count()).toBeGreaterThanOrEqual(4);
      expect(await expandedSection.locator("strong").count()).toBeGreaterThanOrEqual(2);
      assertNoRawFormattingLeaks(await expandedSection.innerText(), "Q2 Marathi explanation");
      await assertNoHorizontalOverflow(page, "Q2 Marathi explanation");

      // Switch to English and verify immediate update
      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await expect(expandedSection).toContainText("Explanation");
      await expect(expandedSection).toContainText("Dinabandhu Mitra");
      assertNoRawFormattingLeaks(await expandedSection.innerText(), "Q2 English explanation");
      await assertNoHorizontalOverflow(page, "Q2 English explanation");

      // Report explanation error modal
      await waitAndClick(
        expandedSection.getByRole("button", { name: "Report explanation error" })
      );
      const feedbackDialog = page.getByRole("dialog");
      await expect(feedbackDialog).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(feedbackDialog).toContainText("Report Explanation Error");
      await expect(
        feedbackDialog.getByRole("radio", { name: "Question Error" })
      ).toHaveAttribute("aria-checked", "true");
      await waitAndClick(
        feedbackDialog.getByRole("button", { name: "Close feedback modal" })
      );
      await expect(feedbackDialog).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      // Switch back to Marathi for subsequent steps
      await waitAndClick(page.getByRole("button", { name: "मराठी", exact: true }));
    });

    // 2. Q66 (correct_option = 4): Wrong answer auto-expands, ordered list + diagram image loads + zoom lightbox
    await test.step("Verify Q66 auto-expanded diagram explanation, ordered list, and zoom modal", async () => {
      await jumpToPaletteQuestion(page, 66);
      await selectOptionAndCheck(page, 0); // Option 1 is wrong (correct is 4)
      await expect(page.getByRole("status")).toContainText("Incorrect");

      const expandedSection = page.locator('section[data-testid="explanation-card"]');
      await expect(expandedSection).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      expect(await expandedSection.locator("ol li").count()).toBeGreaterThanOrEqual(3);

      const diagramImg = expandedSection.locator(
        'img[src*="/images/explanations/mpsc-group-c-prelims-2018/q66.png"]'
      );
      await expect(diagramImg).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      const altText = await diagramImg.getAttribute("alt");
      expect((altText ?? "").trim().length).toBeGreaterThan(0);

      await expect
        .poll(
          () =>
            diagramImg.evaluate(
              (el) =>
                el instanceof HTMLImageElement &&
                el.complete &&
                el.naturalWidth > 0
            ),
          { timeout: DEFAULT_ELEMENT_TIMEOUT }
        )
        .toBe(true);

      await assertNoHorizontalOverflow(page, "Q66 diagram explanation");

      // Open and close zoom lightbox
      await waitAndClick(
        expandedSection.getByRole("button", { name: "Zoom explanation diagram" })
      );
      const zoomDialog = page.getByRole("dialog", {
        name: "Explanation diagram zoom view",
      });
      await expect(zoomDialog).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      const zoomImg = zoomDialog.locator("img");
      await expect
        .poll(
          () =>
            zoomImg.evaluate(
              (el) =>
                el instanceof HTMLImageElement &&
                el.complete &&
                el.naturalWidth > 0
            ),
          { timeout: DEFAULT_ELEMENT_TIMEOUT }
        )
        .toBe(true);
      await waitAndClick(
        zoomDialog.getByRole("button", { name: "Close diagram zoom" })
      );
      await expect(zoomDialog).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });
    });

    // 3. Q61 (correct_option = 3): Note: / टीप: dispute strip renders cleanly in both languages
    await test.step("Verify Q61 Note / टीप dispute strip in Marathi and English", async () => {
      await jumpToPaletteQuestion(page, 61);
      await selectOptionAndCheck(page, 0); // Option 1 is wrong (official key is 3)

      const expandedSection = page.locator('section[data-testid="explanation-card"]');
      await expect(expandedSection).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

      const disputeStrip = expandedSection.getByTestId("explanation-dispute-note");
      await expect(disputeStrip).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(disputeStrip).toContainText("टीप:");
      await assertNoHorizontalOverflow(page, "Q61 Marathi dispute strip");

      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await expect(disputeStrip).toContainText("Note:");
      await assertNoHorizontalOverflow(page, "Q61 English dispute strip");

      await waitAndClick(page.getByRole("button", { name: "मराठी", exact: true }));
    });

    // 4. Submit Practice attempt and verify Result & Review filters + explanations
    await submitAndVerifyResult(page);

    await test.step("Verify Result & Review renders diagram, dispute note, and collapse state", async () => {
      // Incorrect filter shows Q61 (dispute note) and Q66 (diagram) auto-expanded
      await waitAndClick(page.getByRole("button", { name: "Incorrect", exact: true }));
      await expect(page.getByTestId("explanation-dispute-note").first()).toBeVisible({
        timeout: DEFAULT_ELEMENT_TIMEOUT,
      });

      const reviewDiagram = page.locator(
        'img[src*="/images/explanations/mpsc-group-c-prelims-2018/q66.png"]'
      );
      await expect(reviewDiagram).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect
        .poll(
          () =>
            reviewDiagram.evaluate(
              (el) =>
                el instanceof HTMLImageElement &&
                el.complete &&
                el.naturalWidth > 0
            ),
          { timeout: DEFAULT_ELEMENT_TIMEOUT }
        )
        .toBe(true);

      // Correct filter shows Q2 collapsed initially until clicked
      await waitAndClick(page.getByRole("button", { name: "Correct", exact: true }));
      const viewBtn = page
        .getByTestId("explanation-card")
        .getByRole("button", { name: /स्पष्टीकरण पहा|View Explanation/i })
        .first();
      await expect(viewBtn).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await waitAndClick(viewBtn);

      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await expect(
        page.locator('section[data-testid="explanation-card"]').first()
      ).toContainText("Dinabandhu Mitra");
    });
  });
});
