import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileForm } from "@/features/prep/components/ProfileForm";
import {
  OnboardingModal,
  publishPrepMe,
} from "@/features/prep/components/OnboardingModal";
import type { PrepUserProfileRecord } from "@/features/prep/repositories/profileRepository";

const mockUsePathname = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

function makeProfile(
  overrides: Partial<PrepUserProfileRecord> = {}
): PrepUserProfileRecord {
  return {
    userId: "u-1",
    email: "shashi@mpsc.ai",
    fullName: "Shashikant Mane",
    targetExams: [],
    attemptYear: null,
    prepStage: null,
    district: null,
    category: null,
    age: null,
    phone: null,
    whatsappNumber: null,
    whatsappOptIn: false,
    avatarKey: null,
    onboardingCompleted: false,
    completionPercent: 30,
    missingFields: [
      "target_exams",
      "attempt_year",
      "prep_stage",
      "whatsapp_number",
    ],
    deletedAt: null,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: null,
    ...overrides,
  };
}

describe("ProfileForm & OnboardingModal", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/prep/previous-papers");
    publishPrepMe(null);
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    publishPrepMe(null);
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("renders redesigned ProfileForm with Google meta, progress bar, locked email, and saves all fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        profile: makeProfile({
          targetExams: ["combined_group_c"],
          attemptYear: 2026,
          prepStage: "self_study_revision",
          district: "Pune",
          whatsappNumber: "9876543210",
          whatsappOptIn: true,
          onboardingCompleted: true,
          completionPercent: 100,
        }),
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ProfileForm
        initialProfile={makeProfile()}
        email="shashi@mpsc.ai"
        authProvider="google"
        memberSince="Dec 2026"
      />
    );

    expect(
      screen.getByRole("heading", { name: "Shashikant Mane" })
    ).toBeTruthy();
    expect(screen.getByText("Google Connected")).toBeTruthy();
    expect(screen.getByText("Member since Dec 2026")).toBeTruthy();
    expect(screen.getByText("30% Complete")).toBeTruthy();
    expect(screen.queryByText("+30% Target Exams")).toBeNull();
    expect(screen.getByText("Verified via Google")).toBeTruthy();

    const emailInput = screen.getByLabelText("Email Address") as HTMLInputElement;
    expect(emailInput.readOnly).toBe(true);
    expect(emailInput.value).toBe("shashi@mpsc.ai");

    const saveBtn = screen.getByRole("button", {
      name: "Save Profile",
    }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);

    // Select target exam & attempt year pill chips
    fireEvent.click(screen.getByRole("button", { name: /Combined Group C/i }));
    expect(saveBtn.disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /2026/i }));
    fireEvent.change(screen.getByLabelText(/Preparation Stage/i), {
      target: { value: "self_study_revision" },
    });

    // Searchable district combobox
    const districtInput = screen.getByLabelText(/Home District/i);
    fireEvent.focus(districtInput);
    fireEvent.change(districtInput, { target: { value: "Pune" } });
    fireEvent.click(screen.getByRole("option", { name: "Pune" }));

    // WhatsApp + opt-in
    fireEvent.change(screen.getByLabelText(/WhatsApp Number/i), {
      target: { value: "9876543210" },
    });
    fireEvent.click(
      screen.getByLabelText(/Receive exam dates, official answer key alerts/i)
    );

    // Live completion reaches 100%
    expect(screen.getByText("100% Complete")).toBeTruthy();

    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/prep/profile",
        expect.objectContaining({
          method: "PATCH",
        })
      );
    });
    expect(await screen.findByText("Profile saved successfully.")).toBeTruthy();
    expect(screen.getByText("Just now")).toBeTruthy();
    expect(saveBtn.disabled).toBe(true);
  });

  it("opens 2-step OnboardingModal when onboardingCompleted is false and saves on Start Practicing", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        profile: makeProfile({
          targetExams: ["rajyaseva"],
          attemptYear: 2027,
          whatsappNumber: "9876543210",
          whatsappOptIn: true,
          onboardingCompleted: true,
          completionPercent: 90,
        }),
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OnboardingModal />);
    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => {
      publishPrepMe({
        displayName: "Shashikant Mane",
        onboardingCompleted: false,
        targetExams: [],
        attemptYear: null,
      });
    });

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeTruthy();
    expect(screen.getByText("Personalize your MPSC Prep")).toBeTruthy();
    expect(
      (screen.getByLabelText("Full Name") as HTMLInputElement).value
    ).toBe("Shashikant Mane");

    fireEvent.click(screen.getByRole("button", { name: /Rajyaseva/i }));
    fireEvent.click(screen.getByRole("button", { name: "2027" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    expect(
      screen.getByText("Exam Alerts & Updates (Optional)")
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/WhatsApp Number/i), {
      target: { value: "9876543210" },
    });
    fireEvent.click(
      screen.getByLabelText(/Send me MPSC exam alerts/i)
    );
    fireEvent.click(screen.getByRole("button", { name: "Start Practicing" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/prep/profile",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({
            fullName: "Shashikant Mane",
            targetExams: ["rajyaseva"],
            attemptYear: 2027,
            whatsappNumber: "9876543210",
            whatsappOptIn: true,
            onboardingCompleted: true,
          }),
        })
      );
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("sets onboardingCompleted=true on Skip for now and suppresses modal on /prep/profile", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        profile: makeProfile({ onboardingCompleted: true }),
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(<OnboardingModal />);
    act(() => {
      publishPrepMe({
        displayName: "Shashikant Mane",
        onboardingCompleted: false,
      });
    });

    expect(await screen.findByRole("dialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/prep/profile",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ onboardingCompleted: true }),
        })
      );
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    // Suppressed on /prep/profile
    mockUsePathname.mockReturnValue("/prep/profile");
    rerender(<OnboardingModal />);
    act(() => {
      publishPrepMe({
        displayName: "Shashikant Mane",
        onboardingCompleted: false,
      });
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("persists Step 1 selections when clicking Skip for now on Step 2", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        profile: makeProfile({
          targetExams: ["combined_group_c"],
          attemptYear: 2026,
          onboardingCompleted: true,
          completionPercent: 70,
        }),
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<OnboardingModal />);
    act(() => {
      publishPrepMe({
        displayName: "Shashikant Mane",
        onboardingCompleted: false,
      });
    });

    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: /Combined Group C/i }));
    fireEvent.click(screen.getByRole("button", { name: "2026" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    expect(
      screen.getByText("Exam Alerts & Updates (Optional)")
    ).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "Skip for now" })[0]!);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/prep/profile",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({
            fullName: "Shashikant Mane",
            targetExams: ["combined_group_c"],
            attemptYear: 2026,
            onboardingCompleted: true,
          }),
        })
      );
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});
