import type { MetadataRoute } from "next";

import { site } from "@/content/site";

// Las páginas privadas y de clubes llevan su propio "noindex"; aquí solo se cierra la API.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
