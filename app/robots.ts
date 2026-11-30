import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://mpsc.ai"
).replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  // Never index QA / preview environments
  if (SITE_URL.includes("://qa.")) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/prep/sample"],
      disallow: [
        "/api/",
        "/auth/",
        "/prep/attempts/",
        "/prep/my-preparation",
        "/prep/custom-practice",
        "/prep/bookmarks",
        "/prep/mistakes",
        "/prep/profile",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}