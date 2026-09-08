import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://shahresakhtemani.ir";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/account", "/supplier", "/checkout", "/pay"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
