import { expect, test } from "@playwright/test";

test.describe("Step 6C — My Preparation security & responsive layout @regression", () => {
  test("redirects unauthenticated visitor on /prep/my-preparation to /auth/login", async ({
    page,
  }) => {
    await page.goto("/prep/my-preparation", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(
      /\/auth\/login\?next=%2Fprep%2Fmy-preparation/
    );
  });

  test("rejects unauthenticated GET /api/prep/my-preparation with 401 and no-store", async ({
    request,
  }) => {
    const res = await request.get("/api/prep/my-preparation");
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    expect(body.error?.code).toBe("UNAUTHENTICATED");
  });

  test("exposes /prep/my-preparation link on /prep without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/prep", { waitUntil: "domcontentloaded" });
    await expect(
      page.locator('a[href="/prep/my-preparation"]:visible').first()
    ).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  });
});
