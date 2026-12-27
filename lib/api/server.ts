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
/**
 * مبدأ بک‌اند سمت سرور. اول BACKEND_ORIGIN، بعد آدرس مستقیم API که کلاینت هم
 * استفاده می‌کند (NEXT_PUBLIC_API_DIRECT_URL) و در آخر مقدار پیش‌فرض توسعه.
 * بدون این، SSR به پورتی می‌رفت که بک‌اند روی آن نبود و صفحه بی‌صدا خالی می‌شد.
 */
function backendOrigin(): string {
  if (process.env.BACKEND_ORIGIN) return process.env.BACKEND_ORIGIN;
  for (const url of [process.env.NEXT_PUBLIC_API_DIRECT_URL, process.env.NEXT_PUBLIC_API_URL]) {
    if (url && /^https?:\/\//.test(url)) return url.replace(/\/api\/?$/, "");
  }
  return "http://127.0.0.1:8899";
}

const SERVER_BASE = `${backendOrigin()}/api`;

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
): Promise<ServerApiResult<T>> {
  // نکته: روی روت‌های SSG/ISR هیچ فچ no-store/revalidate:0 در زمان اجرا مجاز
  // نیست — Next با خطای static-to-dynamic کل صفحه را 500 یا dynamic می‌کند.
  // پس حالت کش در همه تلاش‌ها یکی است و دور زدن کش پاسخ خطا با پارامتر یکتا
  // در URL انجام می‌شود (BUILD-001).
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate, tags },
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
    // تلاش مجدد با پارامتر یکتا در URL: کش پاسخ خطا دور زده می‌شود بدون
    // no-store، تا صفحه ISR در زمان بیلد به dynamic تنزل نکند (BUILD-001).
    const attemptUrl =
      i === 0 ? url : `${url}${url.includes("?") ? "&" : "?"}_retry=${i}`;
    last = await fetchOnce<T>(attemptUrl, revalidate, tags);
    if (last.kind !== "error") return last;
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, 600));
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
