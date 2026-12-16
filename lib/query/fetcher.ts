import { formatErrorMessage } from "@/lib/format-error-message";

const DEFAULT_TIMEOUT_MS = 8_000;

/**
 * هدرهای درخواست‌های احرازدار.
 * توکن در کوکی httpOnly است و مرورگر خودش آن را می‌فرستد (credentials: include)؛
 * هیچ هدر Authorization دستی لازم نیست.
 */
export function withAuthFormHeader(): Record<string, string> {
  return { Accept: "application/json" };
}

export function withAuthHeader(headers?: HeadersInit): Record<string, string> {
  const incoming = (headers as Record<string, string>) ?? {};
  const out: Record<string, string> = {
    Accept: "application/json",
    ...incoming,
  };
  // فقط وقتی Content-Type مشخص نشده (و FormData نیست) JSON تنظیم می‌کنیم.
  // اگر بدنه FormData است، مرورگر خودش multipart را با boundary درست می‌سازد
  // و نباید Content-Type دستی بزنیم.
  if (!out["Content-Type"] && !out["content-type"]) {
    out["Content-Type"] = "application/json";
  }
  return out;
}

/** Admin writes (Neon cold start + several DB round-trips) */
export const ADMIN_WRITE_TIMEOUT_MS = 45_000;

/**
 * آدرس مستقیم API برای مرورگر.
 *
 * همهٔ مسیرهای فرانت با `/backend/...` نوشته شده‌اند که در next.config به
 * Vercel rewrite وصل است؛ یعنی هر درخواست یک hop اضافه می‌خورد:
 * مرورگر → Vercel → بک‌اند (پارس‌پک) → Supabase. مسیر مستقیم API همان
 * پاسخ را با یک hop کمتر می‌دهد و CORS دامنهٔ سایت روی بک‌اند باز است
 * (کلاینت axios از قبل همین کار را می‌کند). برای خاموش‌کردن:
 * NEXT_PUBLIC_API_DIRECT=0
 */
const DIRECT_API_BASE =
  process.env.NEXT_PUBLIC_API_DIRECT_URL ?? "https://api.shahrsakhtemani.ir/api";

const USE_DIRECT_API = process.env.NEXT_PUBLIC_API_DIRECT !== "0";

/** /backend/admin/pos/products?q=x → https://api…/api/admin/pos/products?q=x */
function directUrlFor(path: string): string | null {
  if (!USE_DIRECT_API) return null;
  if (!path.startsWith("/backend/")) return null;
  return `${DIRECT_API_BASE}${path.slice("/backend".length)}`;
}

export function backendUrlFor(path: string): string {
  return directUrlFor(path) ?? path;
}

/**
 * fetch استاندارد برای React Query (BFF و API داخلی)
 */
export async function queryFetch<T>(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const timeoutMs = init?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchInit = { ...init };
  delete fetchInit.timeoutMs;
  const externalSignal = fetchInit.signal;

  const controller = new AbortController();
  let timedOut = false;
  const abortFromExternal = () => controller.abort();
  if (externalSignal?.aborted) {
    controller.abort();
  } else {
    externalSignal?.addEventListener("abort", abortFromExternal, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetch(backendUrlFor(path), {
      ...fetchInit,
      // کوکی httpOnly نشست همراه درخواست (حتی cross-origin) برود
      credentials: fetchInit.credentials ?? "include",
      signal: controller.signal,
      // با FormData نباید Content-Type بگذاریم؛ مرورگر باید خودش multipart + boundary بسازد
      headers:
        typeof FormData !== "undefined" && fetchInit.body instanceof FormData
          ? { ...withAuthFormHeader(), ...((fetchInit.headers as Record<string, string>) ?? {}) }
          : withAuthHeader(fetchInit.headers),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const payload = data as {
        message?: string;
        detail?: string;
        errors?: Record<string, string[]>;
      };
      const validationMessage = Object.values(payload.errors ?? {})
        .flat()
        .find((message): message is string => typeof message === "string" && message.length > 0);
      const baseMessage = payload.message ?? validationMessage ?? "خطا در دریافت اطلاعات";
      // جزئیات فنی خطای سرور (کلاس خطا و پیام اصلی) اگر بک‌اند فرستاده باشد
      const detail = typeof payload.detail === "string" ? payload.detail.trim() : "";
      const error = new Error(
        formatErrorMessage(detail && !baseMessage.includes(detail) ? `${baseMessage} (${detail})` : baseMessage)
      ) as Error & { status: number; errors?: Record<string, string[]> };
      error.status = res.status;
      if (payload.errors) error.errors = payload.errors;
      throw error;
    }

    return data as T;
  } catch (err) {
    if (timedOut && err instanceof Error && err.name === "AbortError") {
      throw new Error("REQUEST_TIMEOUT");
    }
    throw err;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", abortFromExternal);
  }
}
