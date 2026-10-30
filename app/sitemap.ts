import type { MetadataRoute } from "next";

import { serverApi } from "@/lib/api/server";
import { SITE_URL } from "@/lib/seo";

/** SEO sitemap — static routes + محصولات و مقالات از بک‌اند (کش ۱ ساعته) */
export const revalidate = 3600;

interface SitemapProduct {
  slug?: string;
  updated_at?: string;
}
interface SitemapPost {
  id: number;
  slug?: string;
  created_at?: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: [string, number][] = [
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

  const entries: MetadataRoute.Sitemap = staticRoutes.map(([path, priority]) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority,
  }));

  // محصولات — صفحه‌بندی‌شده (حداکثر ۲۰ صفحه × ۱۰۰ برای اطمینان)
  try {
    for (let page = 1; page <= 20; page++) {
      const res = await serverApi<{ data: SitemapProduct[]; meta?: { last_page?: number } }>(
        `/shop/products?per_page=100&page=${page}`,
        3600,
      );
      const items = res?.data ?? [];
      for (const p of items) {
        if (!p?.slug) continue;
        entries.push({
          url: `${SITE_URL}/products/${encodeURIComponent(p.slug)}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
      const lastPage = res?.meta?.last_page ?? 1;
      if (page >= lastPage || items.length === 0) break;
    }
  } catch {
    // بک‌اند در دسترس نیست — فقط مسیرهای ثابت
  }

  // دسته‌بندی‌ها — URL تمیز /category/[slug]
  try {
    const cats = await serverApi<{ data?: { slug?: string }[] }>(
      "/shop/categories",
      600,
    );
    for (const c of cats?.data ?? []) {
      if (!c?.slug) continue;
      entries.push({
        url: `${SITE_URL}/category/${encodeURIComponent(c.slug)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }
  } catch {
    // بدون دسته‌ها — بقیهٔ sitemap سالم می‌ماند
  }

  // مقالات مجله
  try {
    const res = await serverApi<{ data: SitemapPost[] }>("/shop/posts?per_page=100", 3600);
    for (const post of res?.data ?? []) {
      entries.push({
        url: `${SITE_URL}/blog/${post.id}`,
        lastModified: post.created_at ? new Date(post.created_at) : now,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  } catch {
    // بدون مقالات — فقط مسیرهای ثابت
  }

  return entries;
}
