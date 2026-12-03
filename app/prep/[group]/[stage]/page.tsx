import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import { listPublishedExamsByGroupStage } from "@/features/prep/repositories/catalogueRepository";
import {
  buildGroupStagePath,
  getExamGroupLabel,
  getStageLabel,
} from "@/features/prep/domain/slugs";
import { PaperCard } from "@/features/prep/components/PaperCard";

export const revalidate = 3600;

export async function generateStaticParams() {
  return [];
}

interface GroupStagePageProps {
  params: Promise<{
    group: string;
    stage: string;
  }>;
}

export async function generateMetadata({
  params,
}: GroupStagePageProps): Promise<Metadata> {
  const { group, stage } = await params;
  const groupLabel = getExamGroupLabel(group);
  const stageLabel = getStageLabel(stage);
  const canonical = buildGroupStagePath(group, stage);

  return {
    title: `MPSC ${groupLabel.en} ${stageLabel.en} Previous Year Papers | MPSC.ai`,
    description: `Browse verified MPSC ${groupLabel.en} ${stageLabel.en} (${groupLabel.mr} ${stageLabel.mr}) previous year question papers with subject-wise breakdown and official marking scheme.`,
    keywords: [
      `MPSC ${groupLabel.en} ${stageLabel.en}`,
      `MPSC ${groupLabel.en} PYQ`,
      `MPSC ${groupLabel.en} ${stageLabel.en} question paper`,
      `${groupLabel.mr} ${stageLabel.mr}`,
    ],
    alternates: { canonical },
    openGraph: {
      title: `MPSC ${groupLabel.en} ${stageLabel.en} Previous Year Papers`,
      description: `Official MPSC ${groupLabel.en} ${stageLabel.en} PYQs with bilingual Marathi/English support.`,
      url: canonical,
      siteName: "MPSC.ai",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `MPSC ${groupLabel.en} ${stageLabel.en} Previous Year Papers | MPSC.ai`,
      description: `Solve official MPSC ${groupLabel.en} ${stageLabel.en} previous year question papers in Marathi & English.`,
    },
  };
}

export default async function GroupStageHubPage({ params }: GroupStagePageProps) {
  const { group, stage } = await params;
  const db = await getPrepDb();
  const exams = db ? await listPublishedExamsByGroupStage(db, group, stage) : [];

  if (db && exams.length === 0) {
    notFound();
  }

  const groupLabel = getExamGroupLabel(group);
  const stageLabel = getStageLabel(stage);
  const canonicalPath = buildGroupStagePath(group, stage);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "MPSC Prep", item: "https://mpsc.ai/prep" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Previous Year Papers",
        item: "https://mpsc.ai/prep/previous-papers",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${groupLabel.en} ${stageLabel.en}`,
        item: `https://mpsc.ai${canonicalPath}`,
      },
    ],
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/prep" className="hover:text-slate-900">
          MPSC Prep
        </Link>
        <span>/</span>
        <Link href="/prep/previous-papers" className="hover:text-slate-900">
          Previous Year Papers
        </Link>
        <span>/</span>
        <span className="text-slate-900">
          {groupLabel.en} {stageLabel.en}
        </span>
      </nav>

      <header className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
          {groupLabel.mr} • {stageLabel.mr}
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          MPSC {groupLabel.en} — {stageLabel.en} Papers
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
          All published {groupLabel.en} {stageLabel.en} question papers verified
          against official MPSC final answer keys.
        </p>
      </header>

      {exams.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-600">
          No published papers available in this environment yet.
        </div>
      ) : (
        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => (
            <PaperCard key={exam.id} exam={exam} />
          ))}
        </section>
      )}
    </main>
  );
}