"use client";

import { loadScript, loadStylesheet } from "@/lib/load-external-script";

/** SDK نقشه نشان (Leaflet) — نسخه‌ای که در پروژه استفاده می‌شود */
export const NESHAN_LEAFLET_CSS =
  "https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.css";
export const NESHAN_LEAFLET_JS =
  "https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.js";

/** انتظار تا آماده شدن L پس از لود اسکریپت */
export function waitForLeaflet(timeoutMs = 12_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const leaflet = (window as { L?: { Map?: unknown } }).L;
      if (leaflet?.Map) {
        resolve();
        return;
      }
      if (Date.now() - start > timeoutMs) {
        reject(new Error("Neshan Leaflet SDK timeout"));
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/** بارگذاری یک‌باره CSS/JS نقشه نشان و اطمینان از آماده بودن L */
export async function ensureNeshanLeaflet(): Promise<void> {
  await loadStylesheet(NESHAN_LEAFLET_CSS, "neshan-leaflet-css-v108");
  await loadScript(NESHAN_LEAFLET_JS, "neshan-leaflet-js-v108");
  await waitForLeaflet();
}
