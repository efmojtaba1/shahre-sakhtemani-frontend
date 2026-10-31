/**
 * fetch-based server API برای Server Components / Route Handlers.
 *
 * چرا جدا از axios (lib/api/client)؟
 *  1. fetch بومی Next در Data Cache کش می‌شود (revalidate) — صفحات ISR
 *     بدون هر بار صدا زدن بک‌اندِ کند (~۱ ثانیه) رندر می‌شوند.
 *  2. در یک رندر، درخواست‌های هم‌URL/هم‌گزینه dedupe می‌شوند
 *     (generateMetadata + صفحه با یک fetch حل می‌شود).
 *  3. مستقیم به BACKEND_ORIGIN زده می‌شود، نه از طریق rewrite خودی.
 */
const SERVER_BASE = `${process.env.BACKEND_ORIGIN ?? "http://127.0.0.1:8899"}/api`;

/**
 * نتیجه‌ی تفکیک‌شده: «not-found» یعنی بک‌اند صریحاً ۴۰۴ داد (موجود نیست —
 * ۴۰۴ واقعی درست است)؛ «error» یعنی شبکه/۵xx (گذراست — نباید ۴۰۴ کش شود،
 * صفحه باید throw کند تا ISR نسخه‌ی قبلی سالم را نگه دارد).
 */
export type ServerApiResult<T> =
  | { kind: "ok"; data: T }
  | { kind: "not-found" }
  | { kind: "error" };

async function fetchOnce<T>(
  url: string,
  revalidate: number,
  tags: string[],
  noStore: boolean,
): Promise<ServerApiResult<T>> {
  // نکته: روی روت‌های SSG/ISR هیچ فچ no-store/revalidate:0 در زمان اجرا مجاز
  // نیست — Next با خطای static-to-dynamic کل صفحه را 500 می‌کند. no-store فقط
  // در زمان BUILD (پیش‌رندر) برای دور زدن کشِ پاسخ خطا legal است.
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      ...(noStore ? { cache: "no-store" as const } : { next: { revalidate, tags } }),
    });
    if (res.ok) return { kind: "ok", data: (await res.json()) as T };
    console.error(`[serverApi] ${res.status} ${url}`);
    return { kind: res.status === 404 ? "not-found" : "error" };
  } catch (e) {
    console.error(
      `[serverApi] ERR ${url}:`,
      e instanceof Error ? e.message : e,
    );
    return { kind: "error" };
  }
}

export async function serverApiDetailed<T>(
  path: string,
  revalidate = 300,
  tags: string[] = ["backend"],
): Promise<ServerApiResult<T>> {
  const url = `${SERVER_BASE}${path}`;
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  const attempts = isBuild ? 3 : 1;

  let last: ServerApiResult<T> = { kind: "error" };
  for (let i = 0; i < attempts; i++) {
    last = await fetchOnce<T>(url, revalidate, tags, false);
    if (last.kind !== "error") return last;
    if (i < attempts - 1) {
      await new Promise((r) => setTimeout(r, 600));
      // تلاش بعدی با no-store فقط در بیلد — کشِ پاسخ خطا را دور می‌زند
      if (isBuild) {
        const alt = await fetchOnce<T>(url, revalidate, tags, true);
        if (alt.kind !== "error") return alt;
      }
    }
  }
  return last;
}

export async function serverApi<T>(
  path: string,
  revalidate = 300,
  tags: string[] = ["backend"],
): Promise<T | null> {
  const res = await serverApiDetailed<T>(path, revalidate, tags);
  return res.kind === "ok" ? res.data : null;
}
