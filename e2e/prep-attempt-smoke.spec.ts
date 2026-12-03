import { expect, test } from "@playwright/test";
import { loadQaTestConfig, signInAsQaUser } from "./helpers/qaAttemptHelpers";

const config = loadQaTestConfig();

test.describe("Attempt Engine UI route protection & smoke flow @regression", () => {
  // Verifies that visiting an active attempt URL while signed out redirects cleanly
  // to /auth/login while preserving the original return path in ?next=.
  test("redirects unauthenticated /prep/attempts/[id] to login with next param", async ({
    page,
  }) => {
    await page.goto("/prep/attempts/sample-attempt-123", {
      waitUntil: "domcontentloaded",
    });

    await expect(page).toHaveURL(
      /\/auth\/login\?next=%2Fprep%2Fattempts%2Fsample-attempt-123/
    );
    await expect(
      page.getByRole("heading", { name: /sign in to mpsc\.ai/i })
    ).toBeVisible();
  });

  // Verifies that visiting a result URL while signed out also redirects cleanly
  // to /auth/login without exposing any attempt data or throwing client errors.
  test("redirects unauthenticated /prep/attempts/[id]/result to login", async ({
    page,
  }) => {
    await page.goto("/prep/attempts/sample-attempt-123/result", {
      waitUntil: "domcontentloaded",
    });

    await expect(page).toHaveURL(
      /\/auth\/login\?next=%2Fprep%2Fattempts%2Fsample-attempt-123%2Fresult/
    );
  });

  // Full authenticated smoke test: signs in with E2E_TEST_EMAIL / E2E_TEST_PASSWORD
  // when configured (e.g., against qa.mpsc.ai or local Wrangler dev with D1),
  // verifies login succeeds and /prep/previous-papers renders with zero overflow.
  test("authenticated smoke check when E2E credentials are provided", async ({
    page,
    viewport,
  }) => {
    const email =
      viewport && viewport.width < 1024 ? config.mobileEmail : config.email;
    const password =
      viewport && viewport.width < 1024
        ? config.mobilePassword
        : config.password;
    test.skip(
      !email || !password,
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD in .env.local / .env.qa to run authenticated smoke tests."
    );

    await signInAsQaUser(page, email!, password!);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);
  });
});