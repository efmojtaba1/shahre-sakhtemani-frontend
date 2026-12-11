"use client";

export interface TrackingEvent {
  title: string;
  description?: string | null;
  location?: string | null;
  happened_at?: string | null;
}

interface TrackingMapProps {
  label?: string;
  /** موقعیت روی نقشه — فقط وقتی بک‌اند مختصات واقعی می‌دهد */
  lat?: number | null;
  lng?: number | null;
  zoom?: number;
  /** کد رهگیری شرکت حمل و لینک صفحه رهگیری */
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  /** اسکن‌های واقعی شرکت حمل (تایم‌لاین) */
  events?: TrackingEvent[];
}

/**
 * ردیابی مرسوله: نقشه فقط با مختصات واقعی + تایم‌لاین اسکن‌های شرکت حمل.
 * بدون مختصات، به‌جای نقشهٔ ساختگی، اطلاعات رهگیری واقعی نمایش داده می‌شود.
 */
export function TrackingMap({
  label = "موقعیت فعلی مرسوله",
  lat,
  lng,
  zoom = 12,
  trackingNumber,
  trackingUrl,
  events = [],
}: TrackingMapProps) {
  const hasCoords = typeof lat === "number" && typeof lng === "number";
  const src = hasCoords
    ? `https://neshan.org/maps/embed?lat=${lat}&lng=${lng}&zoom=${zoom}`
    : null;
  const lastEvent = events.length > 0 ? events[events.length - 1] : null;

  return (
    <div className="overflow-hidden rounded-2xl">
      {src ? (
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
            {lastEvent?.happened_at ? (
              <p className="num mt-0.5 text-[10px] text-ink-muted">
                آخرین بروزرسانی: {lastEvent.happened_at}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {(trackingNumber || trackingUrl || events.length > 0) && (
        <div className="space-y-3 border-t border-border-subtle/50 bg-white p-4">
          {(trackingNumber || trackingUrl) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-ink-muted">کد رهگیری شرکت حمل</span>
              {trackingUrl ? (
                <a
                  href={trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="num font-bold text-brand hover:underline"
                >
                  {trackingNumber ?? "صفحه رهگیری"}
                </a>
              ) : (
                <span className="num font-bold text-ink-secondary">{trackingNumber}</span>
              )}
            </div>
          )}

          {events.length > 0 && (
            <ol className="space-y-3">
              {events.map((event, index) => (
                <li key={`${event.title}-${index}`} className="flex gap-3">
                  <span className="mt-1 flex flex-col items-center">
                    <span
                      className={`size-2.5 rounded-full ${index === events.length - 1 ? "bg-success" : "bg-surface-lavender"}`}
                    />
                    {index < events.length - 1 && (
                      <span className="mt-1 h-full w-px flex-1 bg-border-subtle" />
                    )}
                  </span>
                  <div className="min-w-0 pb-1">
                    <p className="text-xs font-bold text-ink">{event.title}</p>
                    {event.location ? (
                      <p className="mt-0.5 text-[11px] text-ink-muted">{event.location}</p>
                    ) : null}
                    {event.description ? (
                      <p className="mt-0.5 text-[11px] leading-5 text-ink-faint">{event.description}</p>
                    ) : null}
                    {event.happened_at ? (
                      <p className="num mt-0.5 text-[10px] text-ink-faint">{event.happened_at}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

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
