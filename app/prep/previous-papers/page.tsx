import type { Metadata } from "next";
import Link from "next/link";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  listPublishedExams,
  type PublishedExamSummary,
} from "@/features/prep/repositories/catalogueRepository";
import {
  buildGroupStagePath,
  getExamGroupLabel,
  getStageLabel,
} from "@/features/prep/domain/slugs";
import { PaperCard } from "@/features/prep/components/PaperCard";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "MPSC Previous Year Question Papers (Group C Prelims PYQs) | MPSC.ai",
  description:
    "Browse verified MPSC Group C Prelims previous year question papers (2018–2025) by exam group, stage, and year with subject-wise question count, official +1.0/-0.25 marking scheme, and Marathi/English practice.",
  keywords: [
    "MPSC previous year question papers",
    "MPSC Group C Prelims question papers PDF",
    "MPSC Group C PYQ 2018 2019 2021 2022 2024 2025",
    "MPSC Combine Group C prelims paper",
  ],
  alternates: {
    canonical: "/prep/previous-papers",
  },
  openGraph: {
    title: "MPSC Previous Year Question Papers | MPSC.ai",
    description:
      "Solve official MPSC Group C Prelims PYQ papers online with bilingual Marathi/English toggle and subject breakdown.",
    url: "/prep/previous-papers",
    siteName: "MPSC.ai",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MPSC Previous Year Question Papers | MPSC.ai",
    description:
      "Verified MPSC Group C Prelims PYQs with subject distribution and official marking scheme.",
  },
};

function groupExamsByCategory(exams: PublishedExamSummary[]) {
  const map = new Map<string, PublishedExamSummary[]>();
  for (const exam of exams) {
    const key = `${exam.exam_code}::${exam.stage}`;
    const list = map.get(key) ?? [];
    list.push(exam);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([key, items]) => {
    const [examCode, stage] = key.split("::");
    return { examCode, stage, items };
  });
}

export default async function PreviousPapersPage() {
  const db = await getPrepDb();
  let exams: PublishedExamSummary[] = [];
  if (db) {
    try {
      exams = await listPublishedExams(db);
    } catch {
      // Unmigrated local Wrangler D1 during CI build
      exams = [];
    }
  }
  const grouped = groupExamsByCategory(exams);

  const papersJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "MPSC Previous Year Question Papers",
        url: "https://mpsc.ai/prep/previous-papers",
        description:
          "Verified MPSC Group C Prelims previous year question papers with subject-wise question counts and official marking schemes.",
        inLanguage: ["en-IN", "mr-IN"],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MPSC Prep", item: "https://mpsc.ai/prep" },
          {
            "@type": "ListItem",
            position: 2,
            name: "Previous Year Papers",
            item: "https://mpsc.ai/prep/previous-papers",
          },
        ],
      },
    ],
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(papersJsonLd) }}
      />
      <header className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          MPSC Previous Year Question Papers
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
          Select a verified paper to inspect its subject-wise distribution,
          marking scheme, and start practicing.
        </p>
      </header>

      {grouped.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No published papers found yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Papers appear here automatically once validated and published.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {grouped.map(({ examCode, stage, items }) => {
            const group = getExamGroupLabel(examCode);
            const stageLabel = getStageLabel(stage);
            const groupHref = buildGroupStagePath(examCode, stage);

            return (
              <section key={`${examCode}-${stage}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                      {group.en} — {stageLabel.en}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {group.mr} • {stageLabel.mr}
                    </p>
                  </div>
                  <Link
                    href={groupHref}
                    className="text-xs font-semibold text-[#EA580C] hover:text-[#FF6B00]"
                  >
                    Open {group.en} hub →
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((exam) => (
                    <PaperCard key={exam.id} exam={exam} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}