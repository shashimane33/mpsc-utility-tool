import { expect, test } from "@playwright/test";

test.describe("Attempt Engine API security & cache contract @regression", () => {
  // Verifies that creating a new paper attempt is blocked for signed-out visitors
  // and that the response is marked no-store so CDN caches never store auth errors.
  test("blocks unauthenticated POST /api/prep/attempts with 401 and no-store", async ({
    request,
  }) => {
    const res = await request.post("/api/prep/attempts", {
      data: { examId: "mpsc-group-c-prelims-2018", mode: "exam" },
    });

    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    expect(body.error?.code).toBe("UNAUTHENTICATED");
  });

  // Verifies that every attempt-scoped endpoint (read, autosave, pause, practice-check,
  // submit, and discard) enforces authentication and private no-store caching.
  const protectedEndpoints: Array<{
    method: "GET" | "PATCH" | "POST";
    path: string;
    body?: Record<string, unknown>;
  }> = [
    { method: "GET", path: "/api/prep/attempts/fake-attempt-id" },
    {
      method: "PATCH",
      path: "/api/prep/attempts/fake-attempt-id/answers",
      body: { answers: [] },
    },
    {
      method: "POST",
      path: "/api/prep/attempts/fake-attempt-id/pause",
      body: { action: "pause" },
    },
    {
      method: "POST",
      path: "/api/prep/attempts/fake-attempt-id/practice-check",
      body: { attemptQuestionId: "q1", selectedOption: 1 },
    },
    {
      method: "POST",
      path: "/api/prep/attempts/fake-attempt-id/submit",
      body: { autoSubmitted: false },
    },
    { method: "POST", path: "/api/prep/attempts/fake-attempt-id/discard" },
  ];

  for (const endpoint of protectedEndpoints) {
    test(`rejects unauthenticated ${endpoint.method} ${endpoint.path} with 401`, async ({
      request,
    }) => {
      const res = await request.fetch(endpoint.path, {
        method: endpoint.method,
        data: endpoint.body,
      });

      expect(res.status()).toBe(401);
      expect(res.headers()["cache-control"]).toContain("no-store");
      const body = await res.json();
      expect(body.error?.code).toBe("UNAUTHENTICATED");
    });
  }
});