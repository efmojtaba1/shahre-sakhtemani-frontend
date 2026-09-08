import type { MetadataRoute } from "next";

/** SEO sitemap — all public routes (doc: سرعت و سئو در اولویت) */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://shahresakhtemani.ir";
  const now = new Date();

  const routes: [string, number][] = [
    ["", 1],
    ["/products", 0.9],
    ["/credit", 0.9],
    ["/export", 0.8],
    ["/inquiry", 0.8],
    ["/guides", 0.8],
    ["/projects", 0.7],
    ["/blog", 0.7],
    ["/compare", 0.5],
    ["/login", 0.3],
    ["/register", 0.3],
    ["/supplier/register", 0.6],
  ];

  return routes.map(([path, priority]) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority,
  }));
}
