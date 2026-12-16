import type { Metadata } from "next";
import { LockedLink } from "@/components/LockedLink";
import {
  GROUP_C_SPOTLIGHT_CONFIG,
  SHOW_GROUP_C_SPOTLIGHT,
} from "@/config/groupCSpotlight";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  getHeroPreviewQuestions,
  type HeroPreviewQuestion,
} from "@/features/prep/repositories/heroPreviewRepository";
import {
  listPublishedExamsByGroupStage,
  type PublishedExamSummary,
} from "@/features/prep/repositories/catalogueRepository";
import {
  getPublicCustomPracticeMetadata,
  MAX_CUSTOM_PRACTICE_QUESTIONS,
  type PublicCustomPracticeMetadata,
} from "@/features/prep/repositories/customPracticeRepository";
import { GroupCSpotlightSection } from "@/features/home/GroupCSpotlightSection";
import { HeroMiniQuiz } from "@/features/home/HeroMiniQuiz";
import { HomeCustomDrillBuilder } from "@/features/home/HomeCustomDrillBuilder";
import { ShowcaseCards } from "@/features/home/ShowcaseCards";
import { UtilitiesMarquee } from "@/features/home/UtilitiesMarquee";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "MPSC.ai — MPSC Group C Prelims PYQs, Practice Mode & Free Exam Tools",
  description:
    "Practice verified MPSC Group C Prelims previous year question papers in timed Exam Mode or instant-feedback Practice Mode with Marathi & English toggle, official +1.0/-0.25 marking, and Mistake Notebook.",
  keywords: [
    "MPSC Group C Prelims PYQ",
    "MPSC Group C previous year papers",
    "MPSC Prep",
    "MPSC mock test online free",
    "MPSC practice paper Marathi English",
    "MPSC Combine Group C preparation",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "MPSC.ai — MPSC Group C Prelims PYQs & Exam Practice Platform",
    description:
      "Solve verified MPSC previous year papers in Marathi & English with official negative marking, subject analytics, and free browser-local tools.",
    url: "/",
    siteName: "MPSC.ai",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MPSC.ai — MPSC Group C Prelims PYQs & Exam Practice",
    description:
      "Solve official MPSC Group C Prelims previous year papers in Marathi & English with +1.0/-0.25 scoring and Mistake Notebook.",
  },
};

const PROOF_METRICS = [
  { label: "Verified Official Keys", dotClass: "bg-emerald-500" },
  { label: "Marathi & English", dotClass: "bg-[#FF6B00]" },
  { label: "100% Browser-Local Utilities", dotClass: "bg-indigo-500" },
  { label: "Account-Synced Progress", dotClass: "bg-amber-500" },
] as const;

function ProofMetricsTrack({ hidden }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-6 pr-6"
    >
      {PROOF_METRICS.map((item) => (
        <span
          key={`${hidden ? "dup-" : ""}${item.label}`}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-xs font-medium text-slate-600"
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${item.dotClass}`}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export default async function HomePage() {
  const db = await getPrepDb();
  let previewQuestions: HeroPreviewQuestion[] = [];
  let groupCPrelimsPapers: PublishedExamSummary[] = [];
  let publicCustomMeta: PublicCustomPracticeMetadata = {
    examGroups: [],
    years: [],
    subjects: [],
    cells: [],
    maxQuestionsPerSession: MAX_CUSTOM_PRACTICE_QUESTIONS,
  };

  if (db) {
    try {
      const [previews, spotlightData] = await Promise.all([
        getHeroPreviewQuestions(db),
        SHOW_GROUP_C_SPOTLIGHT
          ? Promise.all([
              listPublishedExamsByGroupStage(
                db,
                GROUP_C_SPOTLIGHT_CONFIG.examCode,
                GROUP_C_SPOTLIGHT_CONFIG.stage
              ),
              getPublicCustomPracticeMetadata(db),
            ])
          : Promise.resolve(null),
      ]);
      previewQuestions = previews;
      if (spotlightData) {
        groupCPrelimsPapers = spotlightData[0];
        publicCustomMeta = spotlightData[1];
      }
    } catch {
      // Unmigrated local Wrangler D1 during CI build
      previewQuestions = [];
      groupCPrelimsPapers = [];
    }
  }

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://mpsc.ai/#organization",
        name: "MPSC.ai",
        url: "https://mpsc.ai",
        description:
          "Bilingual Marathi and English MPSC Group C Prelims previous year question paper practice platform and aspirant utility suite.",
      },
      {
        "@type": "WebSite",
        "@id": "https://mpsc.ai/#website",
        url: "https://mpsc.ai",
        name: "MPSC.ai",
        inLanguage: ["en-IN", "mr-IN"],
        publisher: { "@id": "https://mpsc.ai/#organization" },
      },
      {
        "@type": "WebApplication",
        "@id": "https://mpsc.ai/#mpsc-prep",
        name: "MPSC Prep — Official Previous Year Papers & Practice",
        url: "https://mpsc.ai/prep",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: ["en-IN", "mr-IN"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
        featureList: [
          "Official MPSC Group C Prelims Previous Year Question Papers",
          "Timed Exam Mode and Instant-Feedback Practice Mode",
          "Bilingual Marathi and English Question Toggle",
          "Official +1.0 / -0.25 Negative Marking Engine",
          "Custom PYQ Practice Builder, Mistake Notebook, and Subject Mastery Analytics",
          "25-Question Free Guest Sample Mock Test without Sign-In",
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      {/* Section 1: Kinetic Study Studio Split Hero + 5-Q Interactive PYQ Card */}
      <section className="bg-blueprint-light relative overflow-hidden border-b border-slate-200">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 75% 40%, rgba(255, 107, 0, 0.12), transparent 55%)",
          }}
        />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 pt-5 pb-8 sm:px-6 sm:pt-7 sm:pb-10 lg:grid-cols-12 lg:items-start lg:gap-8 lg:px-8 lg:pt-8 lg:pb-12">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-6 lg:pt-14">
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50/90 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-900 uppercase">
              VERIFIED OFFICIAL PYQS • MARATHI &amp; ENGLISH
            </span>

            <h1 className="mt-3 text-[30px] leading-[1.12] font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Practice Like Exam Day. Every Single Day.
            </h1>

            <p className="mt-2.5 max-w-xl text-sm leading-relaxed font-medium text-slate-700 sm:text-base">
              Solve verified MPSC previous year papers with official negative
              marking, subject analytics, and a Mistake Notebook.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <LockedLink
                href="/prep/sample"
                aria-label="Start 15-Min Free Mock"
                pendingLabel="Starting Mock..."
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-3.5 py-2.5 text-center text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#e56000] sm:px-5 sm:text-sm"
              >
                <span className="sm:hidden">15-Min Free Mock</span>
                <span className="hidden sm:inline">Start 15-Min Free Mock</span>
              </LockedLink>
              <LockedLink
                href="/prep"
                aria-label="Explore Official Papers"
                pendingLabel="Opening..."
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-slate-900 bg-white px-3.5 py-2.5 text-center text-xs font-extrabold text-slate-900 transition-colors hover:bg-slate-900 hover:text-white sm:px-5 sm:text-sm"
              >
                <span className="sm:hidden">Official PYQs</span>
                <span className="hidden sm:inline">Explore Official Papers</span>
              </LockedLink>
            </div>
          </div>

          {/* Right Column: Interactive 5-Q Card */}
          <div className="min-w-0 lg:col-span-6">
            <HeroMiniQuiz questions={previewQuestions} />
          </div>
        </div>

        {/* Moving Trust Ticker (< md) & Static Single-Row Strip (md+) */}
        <div
          aria-label="Platform highlights"
          className="relative border-y border-slate-200/80 bg-white/80 backdrop-blur-xs"
        >
          <div className="marquee-wrapper overflow-hidden py-2.5 md:hidden">
            <div className="animate-marquee flex w-max">
              <ProofMetricsTrack />
              <ProofMetricsTrack hidden />
            </div>
          </div>

          <div className="mx-auto hidden max-w-7xl items-center justify-center gap-8 px-6 py-2.5 md:flex lg:px-8">
            {PROOF_METRICS.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${item.dotClass}`}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {SHOW_GROUP_C_SPOTLIGHT && (
        <>
          {/* Section 2: Group C Prelims 6-Paper Spotlight (Dark #0B1120) */}
          <GroupCSpotlightSection papers={groupCPrelimsPapers} />

          {/* Section 3: Interactive Custom PYQ Drill Builder (Light #FAF9F6) */}
          <HomeCustomDrillBuilder initialPublicMeta={publicCustomMeta} />
        </>
      )}

      {/* Section 4: Deep Obsidian Showcase Band */}
      <section
        aria-labelledby="obsidian-showcase-heading"
        className="bg-blueprint-dark py-14 text-white lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="obsidian-showcase-heading"
              className="text-2xl font-black tracking-tight text-white sm:text-4xl"
            >
              Everything You Need to Crack MPSC
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              A focused exam simulator, targeted custom drills, and automatic
              mistake tracking—built strictly around official MPSC papers.
            </p>
          </div>

          <ShowcaseCards />
        </div>
      </section>

      {/* Section 3: Free MPSC Utilities Infinite Sliding Train */}
      <UtilitiesMarquee />
    </div>
  );
}
