import { describe, expect, it } from "vitest";
import { sanitizeNextPath } from "@/lib/supabase/redirect";
import { PrepHttpError, toPrepErrorResponse } from "@/features/prep/server/authGuard";

describe("sanitizeNextPath", () => {
  it("allows safe relative internal paths", () => {
    expect(sanitizeNextPath("/prep/previous-papers")).toBe("/prep/previous-papers");
    expect(sanitizeNextPath("/prep/group-c/prelims/2018/paper?mode=exam")).toBe(
      "/prep/group-c/prelims/2018/paper?mode=exam"
    );
  });

  it("rejects external URLs, protocol-relative URLs, and backslash tricks", () => {
    expect(sanitizeNextPath("https://evil.com")).toBe("/prep");
    expect(sanitizeNextPath("//evil.com")).toBe("/prep");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/prep");
    expect(sanitizeNextPath("")).toBe("/prep");
    expect(sanitizeNextPath(null)).toBe("/prep");
  });
});

describe("toPrepErrorResponse", () => {
  it("serializes PrepHttpError with exact status and error code", async () => {
    const res = toPrepErrorResponse(
      new PrepHttpError(401, "UNAUTHENTICATED", "Sign in required")
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).toEqual({
      error: { code: "UNAUTHENTICATED", message: "Sign in required" },
    });
  });
});