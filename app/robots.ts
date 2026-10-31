import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

/**
 * سیاست صریح کرالرهای AI (به‌علاوه‌ی قانون پیش‌فرض).
 * بات‌های «قابلیت استناد در جست‌وجوی AI» صریحاً Allow می‌شوند تا سیاست
 * قابل‌ممیزی باشد (OAI-SearchBot = ChatGPT Search، Claude-SearchBot = Claude
 * search، PerplexityBot = Perplexity). بات‌های آموزش (GPTBot/ClaudeBot/
 * Google-Extended) هم باز است — انتخاب لایسنسینگ، نه مانع دیده‌شدن.
 * منبع: مستندات رسمی OpenAI/Anthropic/Google crawlers.
 */
const AI_SEARCH_CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Google-Extended",
  "GPTBot",
  "Applebot-Extended",
];

const DISALLOWED = [
  "/admin",
  "/account",
  "/supplier",
  "/checkout",
  "/pay",
  "/api",
  "/backend",
  "/auth",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOWED,
      },
      ...AI_SEARCH_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: DISALLOWED,
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
