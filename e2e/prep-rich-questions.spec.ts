import { expect, test, type Page } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  DEFAULT_ELEMENT_TIMEOUT,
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

test.use({ baseURL: config.baseUrl });
test.describe.configure({ mode: "serial" });

test.describe("Phase 7A — Rich Questions & 100-Q Palette Scroll @regression", () => {
  test.beforeEach(({ viewport }) => {
    test.setTimeout(90_000);
    test.skip(
      !config.baseUrl.includes("qa.mpsc.ai") &&
        process.env.E2E_RUN_QA !== "1",
      "Rich-question QA suite targets https://qa.mpsc.ai (or set E2E_RUN_QA=1)."
    );
    const creds = getCredsForViewport(viewport?.width);
    test.skip(
      !creds.email || !creds.password,
      "Set QA test credentials in .env.qa to run rich-question tests."
    );
  });

  test("renders match_pairs, bilingual preamble, loaded image, and scrolls 100-Q palette to Q100 @regression", async ({
    page,
    viewport,
  }) => {
    const creds = getCredsForViewport(viewport?.width);
    await signInAsQaUser(page, creds.email!, creds.password!);

    await page.goto(PAPER_PATH, { waitUntil: "load" });
    await startOrRestartMode(page, "exam");
    await verifyQuestionAndOptionsVisible(page, 1);

    // 1. Q2: match_pairs renders cleanly as 2-col table with zero overflow in mr & en
    await test.step("Verify match_pairs table in Marathi and English with zero horizontal overflow", async () => {
      await jumpToPaletteQuestion(page, 2);
      const matchTable = page.getByTestId("question-match-pairs").locator("table");
      await expect(matchTable).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(matchTable.locator("tr")).toHaveCount(4);
      await assertNoHorizontalOverflow(page, "Q2 match_pairs (Marathi)");

      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await expect(matchTable).toBeVisible();
      await assertNoHorizontalOverflow(page, "Q2 match_pairs (English)");

      await waitAndClick(page.getByRole("button", { name: "मराठी", exact: true }));
    });

    // 2. Q61: preamble renders in both mr and en
    await test.step("Verify preamble renders in both Marathi and English", async () => {
      await jumpToPaletteQuestion(page, 61);
      const preamble = page.getByTestId("question-preamble");
      await expect(preamble).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect(preamble).toContainText("पुढील माहिती");

      await waitAndClick(page.getByRole("button", { name: "EN", exact: true }));
      await expect(preamble).toContainText("Study the following information");

      await waitAndClick(page.getByRole("button", { name: "मराठी", exact: true }));
    });

    // 3. Q69: active has_image = 1 question renders a loaded <img> (naturalWidth > 0)
    await test.step("Verify has_image=1 renders loaded diagram image", async () => {
      await jumpToPaletteQuestion(page, 69);
      const img = page.locator('article img[src*="/images/questions/"]').first();
      await expect(img).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      await expect
        .poll(
          () =>
            img.evaluate(
              (el) =>
                el instanceof HTMLImageElement &&
                el.complete &&
                el.naturalWidth > 0
            ),
          { timeout: DEFAULT_ELEMENT_TIMEOUT }
        )
        .toBe(true);
    });

    // 4. 100-Q Palette scrolls (scrollHeight > clientHeight) and reaches Q100
    await test.step("Verify 100-Q palette scrolls and navigates to Q100", async () => {
      if (viewport && viewport.width >= 1024) {
        const paletteNav = page
          .getByRole("navigation", { name: "Question palette" })
          .locator("visible=true")
          .first();
        await expect(paletteNav).toBeVisible({ timeout: DEFAULT_ELEMENT_TIMEOUT });

        const metrics = await paletteNav.evaluate((el) => ({
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        }));
        expect(
          metrics.scrollHeight,
          "Desktop palette grid should overflow vertically so Q1-Q100 scroll"
        ).toBeGreaterThan(metrics.clientHeight);

        const q100Btn = paletteNav.getByRole("button", {
          name: /^Question 100,/,
        });
        await q100Btn.scrollIntoViewIfNeeded();
        await waitAndClick(q100Btn);
      } else {
        const mobilePaletteBtn = page.getByRole("button", { name: /^Palette$/i });
        await waitAndClick(mobilePaletteBtn);

        const drawer = page.getByRole("dialog", {
          name: "Question palette drawer",
        });
        await drawer.waitFor({
          state: "visible",
          timeout: DEFAULT_ELEMENT_TIMEOUT,
        });

        const mobileBody = drawer.getByTestId("mobile-palette-body");
        const metrics = await mobileBody.evaluate((el) => ({
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        }));
        expect(
          metrics.scrollHeight,
          "Mobile palette drawer body should overflow vertically so Q1-Q100 scroll"
        ).toBeGreaterThan(metrics.clientHeight);

        const q100Btn = drawer.getByRole("button", {
          name: /^Question 100,/,
        });
        await q100Btn.scrollIntoViewIfNeeded();
        await waitAndClick(q100Btn);
        await expect(drawer).toBeHidden({ timeout: DEFAULT_ELEMENT_TIMEOUT });
      }

      await verifyQuestionAndOptionsVisible(page, 100);
    });

    await submitAndVerifyResult(page);
  });
});
