import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GroupCSpotlightSection } from "@/features/home/GroupCSpotlightSection";
import { HomeCustomDrillBuilder } from "@/features/home/HomeCustomDrillBuilder";
import {
  buildCustomPracticeHref,
  buildCustomPracticeQueryString,
  parseCustomPracticeSearchParams,
} from "@/features/prep/domain/customPracticeFilters";
import { GROUP_C_SPOTLIGHT_CONFIG } from "@/config/groupCSpotlight";
import type { PublishedExamSummary } from "@/features/prep/repositories/catalogueRepository";
import type { PublicCustomPracticeMetadata } from "@/features/prep/repositories/customPracticeRepository";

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

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: vi.fn().mockReturnValue(null),
}));

function makeGroupCPapers(): PublishedExamSummary[] {
  return [2018, 2019, 2021, 2022, 2024, 2025].map((year) => ({
    id: `mpsc-group-c-prelims-${year}`,
    title: `MPSC Group C Prelims ${year}`,
    exam_code: "group_c",
    stage: "prelims",
    exam_year: year,
    question_paper_code: "set_a",
    advt_no: null,
    conducted_date: null,
    subject_paper: "General Ability",
    total_questions: 100,
    duration_minutes: 60,
    marks_positive_default: 1,
    marks_negative_default: 0.25,
    slug: `mpsc-group-c-prelims-${year}`,
    seo_title: null,
    seo_description: null,
    published_at: null,
    updated_at: null,
  }));
}

function makePublicMeta(): PublicCustomPracticeMetadata {
  const years = [2025, 2024, 2022, 2021, 2019, 2018];
  const subjects = [
    "Current Affairs",
    "Economics",
    "General Science",
    "Geography",
    "History",
    "Maths & Reasoning",
    "Polity",
  ];
  const cells = years.flatMap((examYear) =>
    subjects.map((subject, idx) => ({
      examCode: "group_c",
      stage: "prelims",
      examYear,
      subject,
      eligibleCount: idx === 0 ? 15 : 14,
      unseenCount: null,
    }))
  );

  return {
    examGroups: [{ examCode: "group_c", stage: "prelims" }],
    years,
    subjects,
    cells,
    maxQuestionsPerSession: 100,
  };
}

describe("GroupCSpotlightSection & HomeCustomDrillBuilder", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Group C Spotlight copy, config exam dates, CTAs, and all 6 official paper links", () => {
    render(<GroupCSpotlightSection papers={makeGroupCPapers()} />);

    expect(
      screen.getByText(`TARGET EXAM: ${GROUP_C_SPOTLIGHT_CONFIG.targetExamBadgeDate}`)
    ).toBeTruthy();
    expect(
      screen.getByText(`Target Exam Date: ${GROUP_C_SPOTLIGHT_CONFIG.targetExamFullDate}`)
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "6 Official Papers. Measure Your True Score.",
      })
    ).toBeTruthy();
    expect(
      screen.getByText("खऱ्या MPSC प्रश्नपत्रिकांवर आपल्या तयारीचा अचूक आढावा घ्या")
    ).toBeTruthy();

    expect(
      screen.getByRole("link", { name: "Start Group C Prep" }).getAttribute("href")
    ).toBe("/prep");
    expect(
      screen.getByRole("link", { name: /Explore Official Papers/i }).getAttribute("href")
    ).toBe("/prep/previous-papers");

    for (const year of [2018, 2019, 2021, 2022, 2024, 2025]) {
      const link = screen.getByRole("link", {
        name: new RegExp(`MPSC Group C Prelims ${year}`, "i"),
      });
      expect(link.getAttribute("href")).toBe(
        `/prep/group-c/prelims/${year}/mpsc-group-c-prelims-${year}`
      );
    }

    expect(screen.getByText("Latest")).toBeTruthy();
  });

  it("renders Custom PYQ Drill Builder with no duplicate Question Count, live pool math, and pre-loaded CTA link", () => {
    render(<HomeCustomDrillBuilder initialPublicMeta={makePublicMeta()} />);

    expect(
      screen.getByRole("heading", { name: "Build Your Custom PYQ Drill" })
    ).toBeTruthy();
    expect(
      screen.getByText("आवडते विषय आणि वर्ष निवडून सराव करा")
    ).toBeTruthy();

    // Only one Question Count label and numeric input
    expect(screen.getAllByText(/4\. Question Count/i)).toHaveLength(1);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(1);

    // Default Group C Prelims selected; total = 6 * (15 + 6*14) = 594
    expect(
      screen.getByTestId("home-custom-drill-match-count").textContent
    ).toContain("594 Questions matching your selection");

    // Select 2025 and Polity (14 Qs) + switch count to 10 & language to English
    fireEvent.click(screen.getByRole("button", { name: "2025" }));
    fireEvent.click(screen.getByRole("button", { name: /Polity/i }));
    fireEvent.click(screen.getByRole("button", { name: "10" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));

    const cta = screen.getByRole("link", {
      name: /Build Combined Custom Drill/i,
    });
    expect(cta.getAttribute("href")).toBe(
      "/prep/custom-practice?examCode=group_c&stage=prelims&years=2025&subjects=Polity&count=10&lang=en"
    );
    expect(screen.getByText("Free to try")).toBeTruthy();
  });

  it("hydrates unseen counts and Account-synced progress pill when user is signed in", async () => {
    const supabaseClientModule = await import("@/lib/supabase/client");
    vi.mocked(supabaseClientModule.createSupabaseBrowserClient).mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
        }),
      },
    } as never);

    const publicMeta = makePublicMeta();
    const signedInCells = publicMeta.cells.map((c) => ({
      ...c,
      unseenCount: c.subject === "Polity" ? 5 : c.eligibleCount,
    }));

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ cells: signedInCells }),
      })
    );

    await act(async () => {
      render(<HomeCustomDrillBuilder initialPublicMeta={publicMeta} />);
    });

    expect(screen.getByText("Account-synced progress")).toBeTruthy();
    expect(screen.getByText(/84 Qs \(30 new\)/i)).toBeTruthy();
  });

  it("builds and parses custom practice search params cleanly", () => {
    const href = buildCustomPracticeHref({
      groupKey: "group_c::prelims",
      years: [2024, 2025],
      subjects: ["Polity", "History"],
      count: 30,
      language: "en",
    });
    expect(href).toBe(
      "/prep/custom-practice?examCode=group_c&stage=prelims&years=2025%2C2024&subjects=Polity%2CHistory&count=30&lang=en"
    );

    const parsed = parseCustomPracticeSearchParams(
      {
        examCode: "group_c",
        stage: "prelims",
        years: "2025,2024",
        subjects: "Polity,History",
        count: "30",
        lang: "en",
      },
      100
    );
    expect(parsed).toEqual({
      groupKey: "group_c::prelims",
      years: [2025, 2024],
      subjects: ["Polity", "History"],
      count: 30,
      language: "en",
    });

    expect(
      buildCustomPracticeQueryString({
        examCode: "group_c",
        stage: "prelims",
        years: "2025",
      })
    ).toBe("examCode=group_c&stage=prelims&years=2025");
  });
});
