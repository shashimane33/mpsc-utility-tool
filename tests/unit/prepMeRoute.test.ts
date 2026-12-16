import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrepHttpError } from "@/features/prep/server/authGuard";

const mockRequireAuthenticatedPrepContext = vi.fn();
const mockListPrepFeatureFlags = vi.fn();
const mockGetUserProfile = vi.fn();

vi.mock("@/features/prep/server/authGuard", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/prep/server/authGuard")>();
  return {
    ...actual,
    requireAuthenticatedPrepContext: () => mockRequireAuthenticatedPrepContext(),
  };
});

vi.mock("@/features/prep/repositories/featureFlagRepository", () => ({
  listPrepFeatureFlags: (...args: unknown[]) => mockListPrepFeatureFlags(...args),
}));

vi.mock("@/features/prep/repositories/profileRepository", () => ({
  getUserProfile: (...args: unknown[]) => mockGetUserProfile(...args),
}));

import { GET } from "@/app/api/prep/me/route";

describe("GET /api/prep/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 with no-store, private cache headers when unauthenticated", async () => {
    mockRequireAuthenticatedPrepContext.mockRejectedValue(
      new PrepHttpError(401, "UNAUTHENTICATED", "Authentication required")
    );

    const response = await GET();
    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store, private");
    expect(await response.json()).toEqual({
      error: {
        code: "UNAUTHENTICATED",
        message: "Authentication required",
      },
    });
  });

  it("returns 503 with no-store, private cache headers when D1 is unavailable", async () => {
    mockRequireAuthenticatedPrepContext.mockRejectedValue(
      new PrepHttpError(503, "DATABASE_UNAVAILABLE", "DB unavailable")
    );

    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store, private");
    expect(await response.json()).toEqual({
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "DB unavailable",
      },
    });
  });

  it("returns 200 with user identity, onboarding state, and boolean feature flags when authenticated", async () => {
    const fakeDb = { prepare: vi.fn() };
    mockRequireAuthenticatedPrepContext.mockResolvedValue({
      user: {
        id: "user-123",
        email: "aspirant@mpsc.ai",
        fullName: "Aarav Deshmukh",
        provider: "google",
        avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
      },
      db: fakeDb,
    });
    mockListPrepFeatureFlags.mockResolvedValue([
      {
        feature_key: "prep_previous_papers",
        is_enabled: 1,
        access_tier: "free",
        description: null,
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        feature_key: "prep_custom_practice",
        is_enabled: 0,
        access_tier: "free",
        description: null,
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);

    mockGetUserProfile.mockResolvedValue({
      userId: "user-123",
      email: "aspirant@mpsc.ai",
      fullName: "Aarav Deshmukh",
      targetExams: ["combined_group_c"],
      attemptYear: 2026,
      prepStage: "beginner",
      district: "Pune",
      category: null,
      age: null,
      phone: null,
      whatsappNumber: null,
      whatsappOptIn: false,
      avatarKey: "saffron",
      onboardingCompleted: false,
      completionPercent: 80,
      missingFields: ["whatsapp_number"],
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: null,
    });

    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store, private");
    expect(mockListPrepFeatureFlags).toHaveBeenCalledWith(fakeDb);
    expect(mockGetUserProfile).toHaveBeenCalledWith(fakeDb, "user-123", {
      email: "aspirant@mpsc.ai",
      fullName: "Aarav Deshmukh",
    });
    expect(await response.json()).toEqual({
      user: {
        id: "user-123",
        email: "aspirant@mpsc.ai",
        provider: "google",
        avatarUrl: "https://lh3.googleusercontent.com/a/avatar",
      },
      profileCompletionPercent: 80,
      displayName: "Aarav Deshmukh",
      avatarKey: "saffron",
      onboardingCompleted: false,
      targetExams: ["combined_group_c"],
      attemptYear: 2026,
      features: {
        prep_previous_papers: true,
        prep_custom_practice: false,
      },
    });
  });

  it("falls back gracefully to 200 with default profile fields if getUserProfile rejects", async () => {
    const fakeDb = { prepare: vi.fn() };
    mockRequireAuthenticatedPrepContext.mockResolvedValue({
      user: {
        id: "user-123",
        email: "aspirant@mpsc.ai",
        fullName: "Aarav Deshmukh",
        provider: "email",
        avatarUrl: null,
      },
      db: fakeDb,
    });
    mockListPrepFeatureFlags.mockResolvedValue([
      {
        feature_key: "prep_previous_papers",
        is_enabled: 1,
        access_tier: "free",
        description: null,
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);
    mockGetUserProfile.mockRejectedValue(new Error("no such table: prep_user_profiles"));

    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store, private");
    expect(await response.json()).toEqual({
      user: {
        id: "user-123",
        email: "aspirant@mpsc.ai",
        provider: "email",
        avatarUrl: null,
      },
      profileCompletionPercent: 0,
      displayName: "Aarav Deshmukh",
      avatarKey: null,
      onboardingCompleted: true,
      targetExams: [],
      attemptYear: null,
      features: {
        prep_previous_papers: true,
      },
    });
  });
});
