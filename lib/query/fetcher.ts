import { formatErrorMessage } from "@/lib/format-error-message";

const DEFAULT_TIMEOUT_MS = 8_000;

/** توکن Sanctum — همان کلیدی که lib/api/client.ts ذخیره می‌کند */
function bearerToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("shahre_sk_token");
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
  const token = bearerToken();
  if (token && !out.Authorization) out.Authorization = `Bearer ${token}`;
  return out;
}

/** Admin writes (Neon cold start + several DB round-trips) */
export const ADMIN_WRITE_TIMEOUT_MS = 45_000;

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
    const res = await fetch(path, {
      ...fetchInit,
      signal: controller.signal,
      headers: withAuthHeader(fetchInit.headers),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const payload = data as {
        message?: string;
        errors?: Record<string, string[]>;
      };
      const validationMessage = Object.values(payload.errors ?? {})
        .flat()
        .find((message): message is string => typeof message === "string" && message.length > 0);
      const error = new Error(
        formatErrorMessage(payload.message ?? validationMessage ?? "خطا در دریافت اطلاعات")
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
