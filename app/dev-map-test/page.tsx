"use client";

/**
 * صفحهٔ موقت دیباگ — اوورلی انتخاب محدودهٔ ارسال را بدون احراز هویت ادمین
 * اجرا می‌کند (fetch کانفیگ نشان stub می‌شود). بعد از ریشه‌یابی حذف شود.
 */

import { useEffect, useState } from "react";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { AdminProductShippingMapOverlay } from "@/components/organisms/admin/AdminProductShippingMapOverlay";
import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";

export default function DevMapTestPage() {
  const [stubbed, setStubbed] = useState(false);
  const [confirmedZone, setConfirmedZone] =
    useState<AdminProductShippingMapZone | null>(null);

  useEffect(() => {
    const orig = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : String(input);
      if (url.includes("/api/admin/neshan/map-config")) {
        return new Response(
          JSON.stringify({
            webKey:
              process.env.NEXT_PUBLIC_NESHAN_WEB_KEY ?? "",
            hasServiceKey: true,
            routeOrigin: { lat: 35.6892, lng: 51.389 },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return orig(input, init);
    };
    setStubbed(true);
    return () => {
      window.fetch = orig;
    };
  }, []);

  if (!stubbed) {
    return <p style={{ padding: 24 }}>در حال آماده‌سازی…</p>;
  }

  return (
    <LocaleProvider initialLocale="fa" lockLocale>
      <div style={{ padding: 24 }}>
        <h1>تست اوورلی نقشه (دیباگ)</h1>
        {confirmedZone && (
          <pre style={{ direction: "ltr", textAlign: "left" }}>
            {JSON.stringify(confirmedZone)}
          </pre>
        )}
        <div
          style={{
            position: "relative",
            height: 600,
            maxWidth: 900,
            border: "1px solid #ccc",
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <AdminProductShippingMapOverlay
            initialZone={null}
            onConfirm={(zone) => setConfirmedZone(zone)}
          />
        </div>
      </div>
    </LocaleProvider>
  );
}
