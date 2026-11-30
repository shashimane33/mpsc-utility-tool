import type { MetadataRoute } from "next";
import { getPrepDb } from "@/features/prep/lib/getPrepDb";
import {
  listPublishedExams,
  listPublishedGroupStages,
} from "@/features/prep/repositories/catalogueRepository";
import {
  buildGroupStagePath,
  buildPaperPath,
} from "@/features/prep/domain/slugs";

export const revalidate = 3600;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://mpsc.ai"
).replace(/\/+$/, "");

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/prep", changeFrequency: "daily", priority: 0.95 },
  { path: "/prep/sample", changeFrequency: "weekly", priority: 0.9 },
  { path: "/prep/previous-papers", changeFrequency: "daily", priority: 0.9 },
  { path: "/photo-resizer", changeFrequency: "monthly", priority: 0.8 },
  { path: "/omr-generator", changeFrequency: "monthly", priority: 0.8 },
  { path: "/typing-simulator", changeFrequency: "monthly", priority: 0.8 },
  { path: "/mpsc-cut-offs", changeFrequency: "monthly", priority: 0.85 },
  { path: "/mpsc-booklist", changeFrequency: "monthly", priority: 0.8 },
  { path: "/eligibility-calculator", changeFrequency: "monthly", priority: 0.8 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const db = await getPrepDb();
  if (!db) {
    return entries;
  }

  let groupStages: Awaited<ReturnType<typeof listPublishedGroupStages>> = [];
  let exams: Awaited<ReturnType<typeof listPublishedExams>> = [];
  try {
    [groupStages, exams] = await Promise.all([
      listPublishedGroupStages(db),
      listPublishedExams(db),
    ]);
  } catch {
    return entries;
  }

  for (const item of groupStages) {
    entries.push({
      url: `${SITE_URL}${buildGroupStagePath(item.exam_code, item.stage)}`,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  for (const exam of exams) {
    const lastModRaw = exam.updated_at || exam.published_at;
    const lastModified = lastModRaw ? new Date(lastModRaw) : undefined;

    entries.push({
      url: `${SITE_URL}${buildPaperPath(
        exam.exam_code,
        exam.stage,
        exam.exam_year,
        exam.slug
      )}`,
      lastModified:
        lastModified && !Number.isNaN(lastModified.getTime())
          ? lastModified
          : undefined,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  return entries;
}
