import { expect, test } from "@playwright/test";

test.describe("Phase 6A — Header auth bounds & Study Tools security gates @regression", () => {
  test("keeps header auth button cleanly inside viewport bounds at desktop and mobile widths", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const viewport = page.viewportSize();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);

    if (viewport && viewport.width >= 1024) {
      const authControl = page
        .locator(
          'header a[href^="/auth/login"], header button[aria-label^="Account menu"], header form[action="/api/auth/signout"] button'
        )
        .first();
      await expect(authControl).toBeVisible();
      const box = await authControl.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
    } else {
      await page.waitForLoadState("load");
      const toggleBtn = page.getByRole("button", { name: "Toggle Menu" });
      const drawer = page.locator("#mobile-navigation-drawer");
      await expect(async () => {
        if ((await toggleBtn.getAttribute("aria-expanded")) !== "true") {
          await toggleBtn.click();
        }
        await expect(drawer).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 10_000 });
      const authControl = drawer
        .locator('a[href^="/auth/login"], form[action="/api/auth/signout"] button')
        .first();
      await expect(authControl).toBeVisible();
      const box = await authControl.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);
    }
  });

  const protectedStudyEndpoints: Array<{
    method: "GET" | "POST" | "DELETE";
    path: string;
    body?: Record<string, unknown>;
  }> = [
    { method: "GET", path: "/api/prep/bookmarks" },
    {
      method: "POST",
      path: "/api/prep/bookmarks",
      body: { questionId: "q1" },
    },
    {
      method: "DELETE",
      path: "/api/prep/bookmarks",
      body: { questionId: "q1" },
    },
    { method: "POST", path: "/api/prep/bookmarks/practice", body: {} },
    { method: "GET", path: "/api/prep/mistakes" },
    { method: "POST", path: "/api/prep/mistakes/practice", body: {} },
  ];

  for (const ep of protectedStudyEndpoints) {
    test(`rejects unauthenticated ${ep.method} ${ep.path} with 401 and no-store`, async ({
      request,
    }) => {
      const res = await request.fetch(ep.path, {
        method: ep.method,
        data: ep.body,
      });
      expect(res.status()).toBe(401);
      expect(res.headers()["cache-control"]).toContain("no-store");
      const body = await res.json();
      expect(body.error?.code).toBe("UNAUTHENTICATED");
    });
  }

  for (const route of ["/prep/bookmarks", "/prep/mistakes"]) {
    test(`redirects signed-out visitor from ${route} to /auth/login`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(
        new RegExp(`/auth/login\\?next=${encodeURIComponent(route)}`)
      );
    });
  }
});
