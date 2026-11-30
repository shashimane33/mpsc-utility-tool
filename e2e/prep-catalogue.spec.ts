import { expect, test } from "@playwright/test";

test.describe("MPSC Prep public catalogue & SEO @regression", () => {
  for (const route of ["/prep", "/prep/previous-papers"]) {
    test(`renders ${route} cleanly without errors or horizontal overflow`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow, `Horizontal overflow on ${route}`).toBe(false);
      expect(pageErrors).toEqual([]);
    });
  }

  test("returns 404 for unknown or malformed paper URLs", async ({ page }) => {
    const res = await page.goto("/prep/group-c/prelims/2099/does-not-exist", {
      waitUntil: "domcontentloaded",
    });
    expect(res?.status()).toBe(404);
  });

  test("exposes valid robots.txt and sitemap.xml", async ({ request }, testInfo) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    const baseUrl = testInfo.project.use.baseURL ?? "";
    if (baseUrl.includes("://qa.")) {
      expect(robotsText).toContain("Disallow: /");
    } else {
      expect(robotsText).toContain("Disallow: /prep/attempts/");
    }

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain("/prep/previous-papers");
  });

  test("keeps MPSC Prep link accessible across homepage and tool routes", async ({
    page,
  }) => {
    for (const route of ["/", "/photo-resizer", "/mpsc-cut-offs"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator('a[href="/prep"]').first()).toBeAttached();
    }
  });
});