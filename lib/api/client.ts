import axios, { AxiosError } from "axios";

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
});

// ── Auth token handling ──────────────────────────────────────────
const TOKEN_KEY = "shahre_sk_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401 → drop token (client components react to auth store change)
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.localStorage.removeItem(TOKEN_KEY);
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
