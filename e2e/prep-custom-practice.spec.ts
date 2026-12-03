import { expect, test } from "@playwright/test";

test.describe("Step 6B — Custom PYQ Practice security & responsive layout @regression", () => {
  test("redirects unauthenticated visitor on /prep/custom-practice to /auth/login", async ({
    page,
  }) => {
    await page.goto("/prep/custom-practice", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(
      /\/auth\/login\?next=%2Fprep%2Fcustom-practice/
    );
  });

  test("rejects unauthenticated GET /api/prep/custom-practice/meta with 401 and no-store", async ({
    request,
  }) => {
    const res = await request.get("/api/prep/custom-practice/meta");
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    expect(body.error?.code).toBe("UNAUTHENTICATED");
  });

  test("rejects unauthenticated POST /api/prep/custom-practice/start with 401 and no-store", async ({
    request,
  }) => {
    const res = await request.post("/api/prep/custom-practice/start", {
      data: { requestedCount: 20, years: [], subjects: [] },
    });
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    expect(body.error?.code).toBe("UNAUTHENTICATED");
  });

  test("keeps /prep hub link to /prep/custom-practice visible without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/prep", { waitUntil: "domcontentloaded" });
    await expect(
      page.locator('a[href="/prep/custom-practice"]:visible').first()
    ).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  });
});
