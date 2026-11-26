
import type { MetadataRoute } from "next";

const SITE_URL = "https://mpsc.ai";

const publicRoutes = [
  "",
  "/about",
  "/contact",
  "/eligibility-calculator",
  "/mpsc-booklist",
  "/mpsc-cut-offs",
  "/omr-generator",
  "/photo-resizer",
  "/privacy-policy",
  "/terms-of-service",
  "/typing-simulator",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
  }));
}
