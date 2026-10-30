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

export async function serverApi<T>(
  path: string,
  revalidate = 300,
  tags: string[] = ["backend"],
): Promise<T | null> {
  // نکته: روی روت‌های SSG/ISR هیچ فچ no-store/revalidate:0 در زمان اجرا مجاز
  // نیست — Next با خطای static-to-dynamic کل صفحه را 500 می‌کند. پس فقط یک
  // فچ کش‌شده؛ خطای لحظه‌ای بک‌اند تا revalidate بعدی دوباره تلاش می‌شود.
  try {
    const res = await fetch(`${SERVER_BASE}${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate, tags },
    });
    if (res.ok) return (await res.json()) as T;
    console.error(`[serverApi] ${res.status} ${path}`);
  } catch (e) {
    console.error(`[serverApi] ERR ${path}:`, e instanceof Error ? e.message : e);
  }
  return null;
}
