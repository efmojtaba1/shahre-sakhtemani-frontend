"use client";

/**
 * Tracking map per UX doc (line 468 «نمایش مسیر حمل‌ونقل روی نقشه»):
 * embedded Neshan map iframe + shipment status. Backend supplies lat/lng
 * (GET /user/orders/{n} → shipment.location) — placeholder route otherwise.
 */
export function TrackingMap({
  origin = "tehran",
  label = "موقعیت فعلی مرسوله",
}: {
  origin?: string;
  label?: string;
}) {
  // Neshan embed (no key needed for basic embed); swap to live GPS when backend pushes
  const src = `https://neshan.org/maps/embed?lat=35.6892&lng=51.389&zoom=11`;

  return (
    <div className="overflow-hidden rounded-2xl">
      <div className="relative h-56 bg-surface-muted md:h-72">
        <iframe
          title="tracking-map"
          src={src}
          className="h-full w-full border-0"
          loading="lazy"
        />
        <div className="absolute bottom-3 right-3 rounded-xl bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur">
          <p className="flex items-center gap-2 text-xs font-bold text-ink">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-success" />
            </span>
            {label}
          </p>
          <p className="num mt-0.5 text-[10px] text-ink-muted">آخرین بروزرسانی: ۲۰ دقیقه پیش</p>
        </div>
      </div>
      {/* alternate navigators (same strip as footer) */}
      <div className="grid grid-cols-3 gap-2 bg-white p-2">
        <a
          href="https://neshan.org/maps"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-surface-muted py-2 text-center text-[11px] font-bold text-ink-secondary hover:bg-field"
        >
          نمایش در نشان
        </a>
        <a
          href="https://maps.google.com"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-surface-muted py-2 text-center text-[11px] font-bold text-ink-secondary hover:bg-field"
        >
          گوگل‌مپ
        </a>
        <a
          href="https://balad.ir"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-surface-muted py-2 text-center text-[11px] font-bold text-ink-secondary hover:bg-field"
        >
          بلد
        </a>
      </div>
    </div>
  );
}
