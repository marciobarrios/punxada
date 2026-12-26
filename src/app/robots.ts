import type { MetadataRoute } from "next";

/**
 * Keeps crawlers off the trip pages. They render on the server for every combination of countries,
 * so a crawl spends Vercel's free CPU. The rest stays open, so crawlers can read its `noindex`.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/*/ruta", "/*/route", "/*/llista", "/*/lista", "/*/list"] } };
}
