"use client";

import { useEffect } from "react";

/**
 * در مرورگر، مسیرهای نسبی /backend/* از پروکسی داخلی Vercel می‌گذرند که در
 * پنجره‌های خرابی DNS/edge به‌صورت منفی کش می‌شود (DEPLOYMENT_NOT_FOUND) و
 * پنل‌های ادمین بی‌صدا خالی می‌شوند. API از سمت خودش CORS دامنهٔ www را باز
 * کرده (پری‌فایت 204 با هدر authorization) — پس fetch مرورگر را یک‌جا بازنویسی
 * می‌کنیم تا مستقیم به API برود. SSR و درخواست‌های غیر /backend دست‌نخورده.
 * مقصد با NEXT_PUBLIC_API_DIRECT_URL بازنویسی‌پذیر است (QA با بک‌اند لوکل)؛
 * پیش‌فرض همان API پروداکشن.
 */
const ABSOLUTE_API =
  process.env.NEXT_PUBLIC_API_DIRECT_URL ?? "https://api.shahrsakhtemani.ir/api";

declare global {
  interface Window {
    __backendFetchRewritten?: boolean;
  }
}

export function FetchBackendRewrite() {
  useEffect(() => {
    if (window.__backendFetchRewritten) return;
    window.__backendFetchRewritten = true;

    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (typeof input === "string" && input.startsWith("/backend/")) {
        input = ABSOLUTE_API + input.slice("/backend".length);
      }
      return originalFetch(input as Parameters<typeof fetch>[0], init);
    };
  }, []);

  return null;
}
