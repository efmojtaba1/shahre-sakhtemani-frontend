"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useCallback, useEffect, useRef, useState } from "react";
import { withAuthHeader } from "@/lib/query/fetcher";
import { useLocale } from "@/components/providers/LocaleProvider";
import { getShippingMapZoneCenter } from "@/lib/admin-shipping-map-zone";
import { loadScript, loadStylesheet } from "@/lib/load-external-script";
import { decodeNeshanPolyline } from "@/lib/neshan-polyline";
import type {
  NeshanDirectionResponse,
  NeshanLatLng,
} from "@/lib/neshan-service";
import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";

const NESHAN_LEAFLET_CSS =
  "https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.css";
const NESHAN_LEAFLET_JS =
  "https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.js";
const LEAFLET_DRAW_CSS =
  "https://cdn.jsdelivr.net/npm/leaflet-draw@1.0.4/dist/leaflet.draw.css";
const LEAFLET_DRAW_JS =
  "https://cdn.jsdelivr.net/npm/leaflet-draw@1.0.4/dist/leaflet.draw.js";

const DEFAULT_CENTER = { lat: 35.6892, lng: 51.389 };
const ZONE_COLOR = "#ea580c";
const ROUTE_COLOR = "#2563eb";

interface NeshanMapConfig {
  webKey: string;
  hasServiceKey: boolean;
  routeOrigin: NeshanLatLng;
}

export interface AdminProductShippingMapOverlayProps {
  initialZone?: AdminProductShippingMapZone | null;
  onConfirm: (zone: AdminProductShippingMapZone) => void;
}

function layerToZone(layer: L.Layer): AdminProductShippingMapZone | null {
  if (layer instanceof L.Circle) {
    const c = layer.getLatLng();
    return {
      type: "circle",
      center: [c.lng, c.lat],
      radius_m: layer.getRadius(),
    };
  }
  if (layer instanceof L.Polygon) {
    const raw = layer.getLatLngs();
    const ring = (Array.isArray(raw[0]) ? raw[0] : raw) as L.LatLng[];
    if (!ring?.length || ring.length < 3) return null;
    return {
      type: "polygon",
      coordinates: ring.map((p) => [p.lng, p.lat]),
    };
  }
  return null;
}

function addZoneToMap(
  drawnItems: L.FeatureGroup,
  zone: AdminProductShippingMapZone
) {
  if (zone.type === "circle") {
    L.circle(L.latLng(zone.center[1], zone.center[0]), {
      radius: zone.radius_m,
      color: ZONE_COLOR,
      fillColor: ZONE_COLOR,
      fillOpacity: 0.15,
    }).addTo(drawnItems);
    return;
  }
  L.polygon(
    zone.coordinates.map(([lng, lat]) => L.latLng(lat, lng)),
    {
      color: ZONE_COLOR,
      fillColor: ZONE_COLOR,
      fillOpacity: 0.15,
    }
  ).addTo(drawnItems);
}

function waitForLeaflet(timeoutMs = 12_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const L = (window as { L?: { Map?: unknown } }).L;
      if (L?.Map) {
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

function getRouteSummary(data: NeshanDirectionResponse): {
  distance: string;
  duration: string;
} | null {
  const leg = data.routes?.[0]?.legs?.[0];
  if (!leg) return null;
  const distance = leg.distance?.text?.trim() ?? "";
  const duration = leg.duration?.text?.trim() ?? "";
  if (!distance && !duration) return null;
  return { distance, duration };
}

/**
 * انتخاب محدوده ارسال روی نقشه نشان (چندضلعی / دایره + مسیر نمونه نشان)
 */
export function AdminProductShippingMapOverlay({
  initialZone,
  onConfirm,
}: AdminProductShippingMapOverlayProps) {
  const { t } = useLocale();
  const mapHostRef = useRef<HTMLDivElement>(null);
  const [mapHost, setMapHost] = useState<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const [mapConfig, setMapConfig] = useState<NeshanMapConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoneError, setZoneError] = useState<string | null>(null);
  const [routeSummary, setRouteSummary] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/neshan/map-config", {
                  headers: withAuthHeader(),
                });
        if (res.status === 401 || res.status === 403) {
          if (!cancelled) setLoadError(t("admin.catalog.mapAuthError"));
          return;
        }
        if (!res.ok) throw new Error("config");
        const json = (await res.json()) as NeshanMapConfig;
        if (!cancelled) setMapConfig(json);
      } catch {
        if (!cancelled) setLoadError(t("admin.catalog.mapLoadError"));
      } finally {
        if (!cancelled) setConfigLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  const clearRouteLayer = useCallback(() => {
    routeLayerRef.current?.remove();
    routeLayerRef.current = null;
    setRouteSummary(null);
  }, []);

  const drawSampleRoute = useCallback(
    async (zone: AdminProductShippingMapZone) => {
      if (!mapConfig?.hasServiceKey || !mapRef.current) {
        setRouteSummary(null);
        return;
      }

      clearRouteLayer();
      const destination = getShippingMapZoneCenter(zone);
      const origin = mapConfig.routeOrigin;

      try {
        const params = new URLSearchParams({
          type: "car",
          origin: `${origin.lat},${origin.lng}`,
          destination: `${destination.lat},${destination.lng}`,
        });
        const res = await fetch(`/api/admin/neshan/direction?${params}`, { headers: withAuthHeader() });
        // نشست httpOnly روی دامنهٔ API است و به Route Handler نمی‌رسد؛
        // پیش‌نمایش مسیر را بی‌صدا رد کن تا خطای گارد ادمین نشان داده نشود
        if (res.status === 401 || res.status === 403) {
          setRouteSummary(null);
          return;
        }
        const json = (await res.json()) as {
          data?: NeshanDirectionResponse;
          error?: string;
        };
        if (!res.ok) throw new Error(json.error ?? "direction");

        const summary = json.data ? getRouteSummary(json.data) : null;
        const encoded = json.data?.routes?.[0]?.overview_polyline?.points;
        if (encoded && mapRef.current) {
          const latlngs = decodeNeshanPolyline(encoded).map(([lat, lng]) =>
            L.latLng(lat, lng)
          );
          if (latlngs.length > 1) {
            routeLayerRef.current = L.polyline(latlngs, {
              color: ROUTE_COLOR,
              weight: 4,
              opacity: 0.85,
            }).addTo(mapRef.current);
          }
        }

        if (summary) {
          setRouteSummary(
            t("admin.catalog.mapRouteSummary", {
              distance: summary.distance || "—",
              duration: summary.duration || "—",
            })
          );
        } else {
          setRouteSummary(null);
        }
      } catch {
        setRouteSummary(t("admin.catalog.mapRouteLoadError"));
      }
    },
    [mapConfig, clearRouteLayer, t]
  );

  const apiKey =
    mapConfig?.webKey?.trim() ||
    process.env.NEXT_PUBLIC_NESHAN_WEB_KEY?.trim() ||
    "";

  // خطای «کلید نقشه تنظیم نشده» به‌جای setState همگام داخل effect،
  // هنگام رندر محاسبه می‌شود (وقتی تنظیمات هنوز نیامده، خطایی نیست)
  const apiKeyMissingError = !configLoading && !apiKey
    ? t("admin.catalog.mapApiKeyMissing")
    : null;

  useEffect(() => {
    if (configLoading) return;

    if (!apiKey) {
      return;
    }

    let cancelled = false;
    const host = mapHost ?? mapHostRef.current;
    if (!host) return;

    (async () => {
      try {
        await loadStylesheet(NESHAN_LEAFLET_CSS, "neshan-leaflet-css-v108");
        await loadStylesheet(LEAFLET_DRAW_CSS, "leaflet-draw-css");
        await loadScript(NESHAN_LEAFLET_JS, "neshan-leaflet-js-v108");
        await waitForLeaflet();
        await loadScript(LEAFLET_DRAW_JS, "leaflet-draw-js");
        if (cancelled || !(mapHost ?? mapHostRef.current)) return;

        const startCenter = initialZone
          ? getShippingMapZoneCenter(initialZone)
          : DEFAULT_CENTER;
        const map = new L.Map(host, {
          key: apiKey,
          maptype: "dreamy",
          poi: false,
          traffic: false,
          fadeAnimation: false,
          center: [startCenter.lat, startCenter.lng],
          zoom: initialZone ? 13 : 11,
        });

        const drawnItems = new L.FeatureGroup();
        map.addLayer(drawnItems);

        if (initialZone) {
          addZoneToMap(drawnItems, initialZone);
          try {
            map.fitBounds(drawnItems.getBounds(), { padding: [32, 32] });
          } catch {
            map.setView([startCenter.lat, startCenter.lng], 13);
          }
          void drawSampleRoute(initialZone);
        }

        const drawControl = new L.Control.Draw({
          position: "topleft",
          draw: {
            marker: false,
            polyline: false,
            rectangle: false,
            circlemarker: false,
            polygon: {
              allowIntersection: false,
              shapeOptions: {
                color: ZONE_COLOR,
                fillColor: ZONE_COLOR,
                fillOpacity: 0.15,
              },
            },
            circle: {
              shapeOptions: {
                color: ZONE_COLOR,
                fillColor: ZONE_COLOR,
                fillOpacity: 0.15,
              },
            },
          },
          edit: {
            featureGroup: drawnItems,
            edit: true,
            remove: true,
          },
        });
        map.addControl(drawControl);

        map.on(L.Draw.Event.CREATED, (e) => {
          drawnItems.clearLayers();
          clearRouteLayer();
          if (e.layer) drawnItems.addLayer(e.layer);
          setZoneError(null);
          const zone = e.layer ? layerToZone(e.layer) : null;
          if (zone) void drawSampleRoute(zone);
        });

        mapRef.current = map;
        drawnItemsRef.current = drawnItems;
        setReady(true);
        setLoadError(null);
      } catch {
        if (!cancelled) setLoadError(t("admin.catalog.mapLoadError"));
      }
    })();

    return () => {
      cancelled = true;
      clearRouteLayer();
      mapRef.current?.remove();
      mapRef.current = null;
      drawnItemsRef.current = null;
      setReady(false);
    };
  }, [
    apiKey,
    configLoading,
    mapHost,
    initialZone,
    t,
    drawSampleRoute,
    clearRouteLayer,
  ]);

  function handleConfirm() {
    const drawnItems = drawnItemsRef.current;
    if (!drawnItems) return;
    const layers = drawnItems.getLayers();
    if (layers.length === 0) {
      setZoneError(t("admin.catalog.mapZoneRequired"));
      return;
    }
    const zone = layerToZone(layers[0]);
    if (!zone) {
      setZoneError(t("admin.catalog.mapZoneRequired"));
      return;
    }
    onConfirm(zone);
  }

  function handleClear() {
    drawnItemsRef.current?.clearLayers();
    clearRouteLayer();
    setZoneError(null);
  }

  const serviceHint =
    mapConfig && !mapConfig.hasServiceKey
      ? t("admin.catalog.mapServiceKeyMissing")
      : null;

  return (
    <div
      className="admin-shipping-map-overlay absolute inset-0 z-20 flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-zinc-800"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.catalog.mapPickerTitle")}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-white/10">
        <div className="min-w-0">
          <p className="text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.catalog.mapPickerTitle")}
          </p>
          <p className="text-xs font-dana text-gray-500">
            {t("admin.catalog.mapDrawHint")}
          </p>
          {routeSummary && (
            <p className="mt-1 text-xs font-dana text-blue-600 dark:text-blue-300">
              {routeSummary}
            </p>
          )}
          {serviceHint && (
            <p className="mt-1 text-xs font-dana text-amber-700 dark:text-amber-300">
              {serviceHint}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={!ready}
            className="cursor-pointer rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-dana text-zinc-600 transition hover:border-orange-300/50 hover:text-orange-300 disabled:opacity-40 dark:border-white/15 dark:text-gray-300"
          >
            {t("admin.catalog.mapClearZone")}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!ready}
            className="cursor-pointer rounded-xl bg-orange-300 px-3 py-1.5 text-xs font-dana-medium text-zinc-800 transition hover:bg-orange-400 disabled:opacity-40 dark:text-zinc-900"
          >
            {t("admin.catalog.mapConfirmZone")}
          </button>
        </div>
      </div>

      {(loadError ?? apiKeyMissingError) ? (
        <p className="flex flex-1 items-center justify-center px-4 text-center text-sm font-dana text-red-500">
          {loadError ?? apiKeyMissingError}
        </p>
      ) : configLoading ? (
        <p className="flex flex-1 items-center justify-center px-4 text-center text-sm font-dana text-gray-500">
          <AdminLoadingState />
        </p>
      ) : (
        <div
          ref={(node) => {
            mapHostRef.current = node;
            setMapHost(node);
          }}
          className="min-h-[280px] flex-1 w-full"
        />
      )}

      {zoneError && (
        <p className="shrink-0 border-t border-gray-100 px-4 py-2 text-center text-sm font-dana text-red-500 dark:border-white/10">
          {zoneError}
        </p>
      )}
    </div>
  );
}
