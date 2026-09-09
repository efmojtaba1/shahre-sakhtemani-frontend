import { formatErrorMessage } from "@/lib/format-error-message";

/**
 * فراخوانی API داخلی Next.js (Route Handlers)
 */
export async function bffFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(options?.headers as Record<string, string>),
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const raw =
      (data as { message?: string }).message ?? "خطا در ارتباط با سرور";
    throw new Error(formatErrorMessage(raw));
  }

  return data as T;
}
