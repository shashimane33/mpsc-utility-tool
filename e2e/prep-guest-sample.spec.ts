import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  DEFAULT_ELEMENT_TIMEOUT,
  DEFAULT_NETWORK_TIMEOUT,
  loadQaTestConfig,
  waitAndClick,
} from "./helpers/qaAttemptHelpers";

const config = loadQaTestConfig();
test.use({ baseURL: config.baseUrl });

test.describe("Step 7B — Stateless 25-Question Guest Sample @regression", () => {
  test.beforeEach(() => {
    test.setTimeout(60_000);
    test.skip(
      !config.baseUrl.includes("qa.mpsc.ai") &&
        process.env.E2E_RUN_QA !== "1",
      "Guest sample QA suite targets https://qa.mpsc.ai (or set E2E_RUN_QA=1)."
    );
  });

  test("loads 25 questions without leaking answer keys, scores cleanly, and shows sign-in CTA @regression", async ({
    page,
    request,
  }) => {
    // 1. API contract check: strips correct_option & returns durationSeconds: 900
    const apiRes = await request.get("/api/prep/guest-sample");
    expect(apiRes.status()).toBe(200);
    const payload = (await apiRes.json()) as {
      durationSeconds: number;
      questions: Array<{ correctOption: number | null }>;
    };
    expect(payload.durationSeconds).toBe(900);
    expect(payload.questions).toHaveLength(25);
    for (const q of payload.questions) {
      expect(q.correctOption).toBeNull();
    }

    // 2. UI flow on /prep/sample
    await page.goto("/prep/sample", { waitUntil: "load" });
    await expect(page.getByText(/Q\.1\/25/)).toBeVisible({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
    await assertNoHorizontalOverflow(page, "guest sample Q.1");

    const firstOption = page.getByRole("radiogroup").getByRole("radio").first();
    await waitAndClick(firstOption);

    const scorePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/prep/guest-sample/score") &&
        res.request().method() === "POST" &&
        res.status() === 200,
      { timeout: DEFAULT_NETWORK_TIMEOUT }
    );
    await waitAndClick(page.getByRole("button", { name: /^Submit$/i }));
    await scorePromise;

    await expect(page.getByText(/Score:/i)).toBeVisible({
      timeout: DEFAULT_ELEMENT_TIMEOUT,
    });
    await expect(
      page.getByRole("link", {
        name: /Sign in free to unlock all papers & Mistake Notebook/i,
      })
    ).toBeVisible();
    await assertNoHorizontalOverflow(page, "guest sample result");
  });
});
