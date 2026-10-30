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
  // نیست — Next با خطای static-to-dynamic کل صفحه را 500 می‌کند. پس در runtime
  // فقط یک فچ کش‌شده. در زمان BUILD (پیش‌رندر) no-store آزاد است و برای
  // ناپایداری دسترسی بین‌الملل به هاست ایران، ۳ تلاش با تأخیر می‌زنیم.
  const url = `${SERVER_BASE}${path}`;
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  const attempts = isBuild ? 3 : 1;

  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        next: { revalidate, tags },
      });
      if (res.ok) return (await res.json()) as T;
      console.error(`[serverApi] ${res.status} ${path} (attempt ${i + 1})`);
    } catch (e) {
      console.error(
        `[serverApi] ERR ${path} (attempt ${i + 1}):`,
        e instanceof Error ? e.message : e,
      );
    }
    if (i < attempts - 1) {
      await new Promise((r) => setTimeout(r, 600));
      // تلاش بعدی با no-store فقط در بیلد — کشِ پاسخ خطا را دور می‌زند
      if (isBuild) {
        try {
          const res = await fetch(url, {
            headers: { Accept: "application/json" },
            cache: "no-store",
          });
          if (res.ok) return (await res.json()) as T;
        } catch {
          /* تلاش بعدی */
        }
      }
    }
  }
  return null;
}
