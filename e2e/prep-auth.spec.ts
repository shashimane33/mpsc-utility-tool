import { expect, test } from "@playwright/test";

test.describe("MPSC Prep authentication & access control", () => {
  test("renders /auth/login cleanly without errors or horizontal overflow @regression", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const res = await page.goto("/auth/login", { waitUntil: "load" });
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /sign in to mpsc\.ai/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /continue with google/i })).toBeVisible();

    // Switch across Email OTP, Password, and Create Account tabs
    const passwordTab = page.getByRole("tab", { name: "Password" });
    await expect(async () => {
      await passwordTab.click();
      await expect(passwordTab).toHaveAttribute("aria-selected", "true", { timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await expect(page.getByLabel("Password")).toBeVisible();

    await page.getByRole("tab", { name: "Create Account" }).click();
    await expect(
      page.getByRole("button", { name: /create account & continue/i })
    ).toBeVisible();

    await page.getByRole("tab", { name: "Email OTP" }).click();
    await expect(
      page.getByRole("button", { name: /send 6-digit login code/i })
    ).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow, "Horizontal overflow on /auth/login").toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("enforces 401 and no-store on unauthenticated /api/prep/me @smoke", async ({
    request,
  }) => {
    const res = await request.get("/api/prep/me");
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");

    const body = await res.json();
    expect(body).toEqual({
      error: {
        code: "UNAUTHENTICATED",
        message: expect.any(String),
      },
    });
  });

  test("blocks open redirects on /api/auth/signout @regression", async ({ request }) => {
    const res = await request.post("/api/auth/signout?next=https://evil.com", {
      maxRedirects: 0,
    });
    expect(res.status()).toBe(303);
    const location = res.headers()["location"] ?? "";
    expect(location).toMatch(/\/prep$/);
    expect(location).not.toContain("evil.com");
  });
});