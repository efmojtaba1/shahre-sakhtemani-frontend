import axios, { AxiosError } from "axios";
import { PROFILE_COMPLETION_PATH } from "@/lib/auth/post-login-redirect";

/**
 * API client for the Laravel backend (ShahreSakhtemani).
 * Client-side: relative `/backend` → Vercel rewrite → Laravel.
 * Server-side (SSR): relative is impossible for axios → absolute BACKEND_ORIGIN/api.
 */

const REL_URL = process.env.NEXT_PUBLIC_API_URL ?? "/backend";

/**
 * در مرورگر، مسیر نسبی /backend یعنی پروکسی داخلی Vercel — که وابسته به
 * سلامت DNS/zone دامنه است و موقع خرابی آن 404 DEPLOYMENT_NOT_FOUND می‌دهد
 * (علت خطای «ورود بیومتریک»). API از سمت خودش CORS دامنهٔ www را باز کرده،
 * پس در مرورگر مستقیم به API می‌رویم؛ مسیر نسبی فقط برای مقاصد خاص دستی می‌ماند.
 */
const ABSOLUTE_API = "https://api.shahrsakhtemani.ir/api";

export const API_BASE_URL =
  typeof window === "undefined" && REL_URL.startsWith("/")
    ? `${process.env.BACKEND_ORIGIN ?? "http://127.0.0.1:8899"}/api`
    : REL_URL.startsWith("/")
      ? ABSOLUTE_API
      : REL_URL;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  timeout: 30_000,
  // کوکی httpOnly نشست همراه درخواست‌ها (حتی cross-origin) ارسال/دریافت شود
  withCredentials: true,
});

// ── Auth hint ───────────────────────────────────────────────────
// توکن واقعی در کوکی httpOnly بک‌اند است و جاوااسکریپت به آن دسترسی ندارد؛
// این کوکی غیرحساس فقط برای تصمیم‌های UI (گارد مسیر، آیکون‌ها) نگه داشته
// می‌شود و مرجع نهایی همیشه پاسخ 401 سرور است.
const AUTH_HINT_COOKIE = "city_auth";
const AUTH_HINT_MAX_AGE = 60 * 60 * 24 * 30;

export function isAuthed(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((c) => c.startsWith(`${AUTH_HINT_COOKIE}=`));
}

export function markAuthed() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_HINT_COOKIE}=1; path=/; max-age=${AUTH_HINT_MAX_AGE}; samesite=lax`;
}

export function clearAuth() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_HINT_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

// On 401 → the session is gone; drop the UI hint
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      clearAuth();
    }
    // پروفایل ناقص: بک‌اند روی عملیات نیازمند هویت ۴۰۹ با code می‌فرستد →
    // به فرم تکمیل با حفظ مقصد فعلی هدایت شود (به‌جای خطای خام در هر صفحه).
    const incomplete =
      error.response?.status === 409 &&
      (error.response.data as { code?: string } | undefined)?.code === "profile_incomplete";
    if (incomplete && typeof window !== "undefined") {
      const here = window.location.pathname + window.location.search;
      if (!window.location.pathname.startsWith(PROFILE_COMPLETION_PATH)) {
        // اینترسپتور خارج از React است و به router دسترسی ندارد؛ ناوبری کامل عمدی است
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(
          `${PROFILE_COMPLETION_PATH}?redirect=${encodeURIComponent(here)}`,
        );
      }
    }
    return Promise.reject(error);
  },
);

/** Normalized API error for UI consumption */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    return new ApiError(
      data?.message ?? error.message ?? "خطای غیرمنتظره",
      error.response?.status ?? 0,
      data?.errors,
    );
  }
  return new ApiError(error instanceof Error ? error.message : "خطای غیرمنتظره", 0);
}
