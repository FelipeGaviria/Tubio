import type { MetadataRoute } from "next";

import { site } from "@/content/site";

// Solo las páginas públicas que queremos en Google. Tarifario y herramientas privadas quedan fuera; Rotaract entra (su portada es pública, los datos piden cuenta).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${site.url}/portafolio`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${site.url}/rotaract`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
