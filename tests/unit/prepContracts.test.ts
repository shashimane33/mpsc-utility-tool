import { describe, expect, it } from "vitest";
import { D1BindingUnavailableError, getD1Binding } from "@/lib/cloudflare/d1";
import { fail, isNonEmptyString, isPositiveInt, ok, parsePrepLanguage } from "@/features/prep/schemas/common";

describe("prep shared contracts", () => {
  it("defaults language to Marathi ('mr') and accepts 'en'", () => {
    expect(parsePrepLanguage(undefined)).toBe("mr");
    expect(parsePrepLanguage("invalid")).toBe("mr");
    expect(parsePrepLanguage("mr")).toBe("mr");
    expect(parsePrepLanguage("en")).toBe("en");
  });

  it("builds consistent ok/fail payloads and basic validators", () => {
    expect(ok({ count: 3 })).toEqual({ ok: true, data: { count: 3 } });
    expect(fail("UNAUTHORIZED", "Sign in required")).toEqual({
      ok: false,
      error: { code: "UNAUTHORIZED", message: "Sign in required" },
    });
    expect(isNonEmptyString("  ")).toBe(false);
    expect(isNonEmptyString("2025")).toBe(true);
    expect(isPositiveInt(10)).toBe(true);
    expect(isPositiveInt(0)).toBe(false);
    expect(isPositiveInt(-2)).toBe(false);
  });

  it("throws D1BindingUnavailableError when DB binding is absent", async () => {
    await expect(getD1Binding()).rejects.toBeInstanceOf(D1BindingUnavailableError);
  });
});