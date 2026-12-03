import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AboutPage from "@/app/about/page";
import PrivacyPolicyPage from "@/app/privacy-policy/page";
import TermsOfServicePage from "@/app/terms-of-service/page";
import { ContactInquiryForm } from "@/components/ContactInquiryForm";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("Footer-linked static & contact pages", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders AboutPage with MPSC Prep, browser-local utilities, and MPSC non-affiliation notice", () => {
    render(<AboutPage />);
    expect(
      screen.getByRole("heading", { name: "About MPSC.ai" })
    ).toBeTruthy();
    expect(
      screen.getAllByText(/Rajyaseva, Group B, and Group C/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Mistake Notebook/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "mpsc.gov.in" })).toBeTruthy();
  });

  it("renders PrivacyPolicyPage without exposing internal infrastructure details", () => {
    const { container } = render(<PrivacyPolicyPage />);
    expect(
      screen.getByRole("heading", { name: "Privacy Policy" })
    ).toBeTruthy();
    expect(screen.getAllByText(/On-Device Utilities/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Essential Session Cookies Only/i)).toBeTruthy();
    expect(screen.getByText(/No Sale of Data & No Spam/i)).toBeTruthy();

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/supabase|cloudflare|\bd1\b|localStorage|cache-control|sb-\*/i);
  });

  it("renders TermsOfServicePage with non-affiliation, accuracy, and no vendor leaks", () => {
    const { container } = render(<TermsOfServicePage />);
    expect(
      screen.getByRole("heading", { name: "Terms of Service" })
    ).toBeTruthy();
    expect(
      screen.getByText(/1\. Non-Affiliation with Government Bodies/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/5\. Limitation of Liability/i)
    ).toBeTruthy();

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/supabase|cloudflare|\bd1\b|passage api/i);
  });

  it("validates ContactInquiryForm fields, builds mailto draft, and supports copy fallback", async () => {
    const launchSpy = vi.fn();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: writeTextMock } });

    render(
      <ContactInquiryForm
        supportEmail="mpsc.ai.support@gmail.com"
        onLaunchMailto={launchSpy}
      />
    );

    const submitBtn = screen.getByRole("button", {
      name: /Open Email Inquiry/i,
    });
    fireEvent.click(submitBtn);

    expect(launchSpy).not.toHaveBeenCalled();
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(4);

    fireEvent.click(
      screen.getByRole("button", { name: "Bug / PYQ / Answer Key" })
    );
    fireEvent.change(screen.getByLabelText("Your Name"), {
      target: { value: "Aarav Patil" },
    });
    fireEvent.change(screen.getByLabelText("Your Email"), {
      target: { value: "aarav@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Subject"), {
      target: { value: "Group C 2024 Q14" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Checking match_pairs alignment on Q14." },
    });

    fireEvent.click(submitBtn);

    expect(launchSpy).toHaveBeenCalledTimes(1);
    const mailtoArg = launchSpy.mock.calls[0]?.[0] as string;
    expect(mailtoArg).toContain("mailto:mpsc.ai.support@gmail.com");
    expect(mailtoArg).toContain(encodeURIComponent("[Feedback] Group C 2024 Q14"));

    expect(screen.getByRole("status")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Copy Inquiry Details/i })
    );

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Copied Details!")).toBeTruthy();
    });
  });
});
