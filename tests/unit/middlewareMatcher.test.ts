import { describe, expect, it } from "vitest";
import { config } from "@/middleware";

function matchesMiddleware(pathname: string): boolean {
  return config.matcher.some((pattern) => {
    if (pattern.endsWith("/:path*")) {
      const prefix = pattern.slice(0, -"/:path*".length);
      return pathname === prefix || pathname.startsWith(`${prefix}/`);
    }
    return pathname === pattern;
  });
}

describe("middleware matcher scope", () => {
  it("keeps private /prep pages and /auth routes covered for cookie refresh", () => {
    const requiredPaths = [
      "/prep/attempts/att-123",
      "/prep/my-preparation",
      "/prep/custom-practice",
      "/prep/bookmarks",
      "/prep/mistakes",
      "/prep/profile",
      "/auth/login",
      "/auth/callback",
      "/api/auth/signout",
    ];

    for (const path of requiredPaths) {
      expect(matchesMiddleware(path), `Expected middleware to match ${path}`).toBe(true);
    }
  });

  it("excludes /api/prep/* endpoints to avoid duplicate supabase.auth.getUser() CPU work", () => {
    const apiPaths = [
      "/api/prep/me",
      "/api/prep/profile",
      "/api/prep/attempts/att-123/answers",
      "/api/prep/bookmarks",
      "/api/prep/custom-practice/meta",
      "/api/prep/mistakes",
      "/api/prep/my-preparation",
    ];

    for (const path of apiPaths) {
      expect(matchesMiddleware(path), `Expected middleware NOT to match ${path}`).toBe(false);
    }
  });
});
