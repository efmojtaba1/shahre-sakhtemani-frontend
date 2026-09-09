import { formatErrorMessage } from "@/lib/format-error-message";

const DEFAULT_TIMEOUT_MS = 8_000;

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
  const { timeoutMs: _t, ...fetchInit } = init ?? {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(path, {
      ...fetchInit,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(fetchInit.headers as Record<string, string>),
      },
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const raw =
        (data as { message?: string }).message ?? "خطا در دریافت اطلاعات";
      throw new Error(formatErrorMessage(raw));
    }

    return data as T;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("REQUEST_TIMEOUT");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
