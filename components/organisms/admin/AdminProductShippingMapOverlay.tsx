"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { appToast } from "@/lib/toast";
import { useCallback, useEffect, useRef, useState } from "react";
import { withAuthHeader } from "@/lib/query/fetcher";
import { useLocale } from "@/components/providers/LocaleProvider";
import { getShippingMapZoneCenter } from "@/lib/admin-shipping-map-zone";
import { loadScript, loadStylesheet } from "@/lib/load-external-script";
import { applyDrawLocalLocale } from "@/lib/leaflet-draw-fa";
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
const LOCATION_COLOR = "#0ea5e9";
/** پین موقعیت دقیق فروشگاه/انبار */
const STORE_COLOR = "#16a34a";

/** پین SVG موقعیت فروشگاه (divIcon بی‌نیاز از تصاویر آیکون Leaflet) */
function storePinIcon(): L.DivIcon {
  return L.divIcon({
    className: "admin-store-pin",
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="34" viewBox="0 0 26 34" aria-hidden="true"><path d="M13 0C5.82 0 0 5.82 0 13c0 9.75 13 21 13 21s13-11.25 13-21C26 5.82 20.18 0 13 0Z" fill="${STORE_COLOR}"/><circle cx="13" cy="13" r="5" fill="#fff"/></svg>`,
    iconSize: [26, 34],
    iconAnchor: [13, 34],
  });
}

/** آیکون موقعیت فعلی (SVG کاربر) */
function CurrentLocationIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <path
        fill="currentColor"
        d="M12 8.25a3.75 3.75 0 1 0 0 7.5a3.75 3.75 0 0 0 0-7.5"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 1.25a.75.75 0 0 1 .75.75v1.282a8.75 8.75 0 0 1 7.968 7.968H22a.75.75 0 0 1 0 1.5h-1.282a8.75 8.75 0 0 1-7.968 7.968V22a.75.75 0 0 1-1.5 0v-1.282a8.75 8.75 0 0 1-7.968-7.968H2a.75.75 0 0 1 0-1.5h1.282a8.75 8.75 0 0 1 7.968-7.968V2a.75.75 0 0 1 .75-.75M4.75 12a7.25 7.25 0 1 0 14.5 0a7.25 7.25 0 0 0-14.5 0"
        clipRule="evenodd"
      />
    </svg>
  );
}

interface NeshanMapConfig {
  webKey: string;
  hasServiceKey: boolean;
  routeOrigin: NeshanLatLng;
}

export interface AdminProductShippingMapOverlayProps {
  initialZone?: AdminProductShippingMapZone | null;
  /** مرکز شروع نقشه وقتی محدوده ای برای نمایش نیست (مثلا فقط مختصات نقطه ذخیره شده) */
  initialCenter?: { lat: number; lng: number } | null;
  /** موقعیت دقیق فروشگاه/انبار که با پین روی نقشه نمایش داده می‌شود */
  initialPoint?: { lat: number; lng: number } | null;
  /** اجازهٔ درج/جابه‌جایی پین موقعیت دقیق با کلیک روی نقشه */
  enablePointPick?: boolean;
  onConfirm: (
    /** محدودهٔ رسم‌شده؛ در حالت انتخاب نقطه می‌تواند null باشد (یعنی بدون محدودیت) */
    zone: AdminProductShippingMapZone | null,
    /** موقعیت دقیق انتخاب‌شده (اگر پین گذاشته شده باشد) */
    point: { lat: number; lng: number } | null
  ) => void;
  /** اگر داده شود دکمه «انصراف» هم کنار پاک کردن/ثبت محدوده نمایش داده می شود */
  onClose?: () => void;
  /** فقط نمایش موقعیت/محدوده: بدون ابزار رسم، بدون جابه جایی پین و بدون دکمه ثبت */
  readOnly?: boolean;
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
  initialCenter,
  initialPoint,
  enablePointPick = false,
  onConfirm,
  onClose,
  readOnly = false,
}: AdminProductShippingMapOverlayProps) {
  const { t, locale } = useLocale();
  const mapHostRef = useRef<HTMLDivElement>(null);
  const [mapHost, setMapHost] = useState<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const locationLayersRef = useRef<L.Layer[]>([]);
  /** پین موقعیت دقیق فروشگاه/انبار (خارج از drawnItems محدوده) */
  const pointMarkerRef = useRef<L.Marker | null>(null);
  const [mapConfig, setMapConfig] = useState<NeshanMapConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [routeSummary, setRouteSummary] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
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
        // متن‌های tooltip ابزار رسم leaflet-draw به زبان فعال
        applyDrawLocalLocale(locale);
        if (cancelled || !(mapHost ?? mapHostRef.current)) return;

        const startCenter = initialZone
          ? getShippingMapZoneCenter(initialZone)
          : initialCenter ?? DEFAULT_CENTER;
        const map = new L.Map(host, {
          key: apiKey,
          maptype: "dreamy",
          poi: false,
          traffic: false,
          fadeAnimation: false,
          center: [startCenter.lat, startCenter.lng],
          zoom: initialZone || initialCenter ? 13 : 11,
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

        // پین موقعیت دقیق فروشگاه/انبار — با کلیک روی نقشه یا درگ جابه‌جا می‌شود
        const placePoint = (latlng: L.LatLng) => {
          if (pointMarkerRef.current) {
            pointMarkerRef.current.setLatLng(latlng);
            return;
          }
          pointMarkerRef.current = L.marker(latlng, {
            icon: storePinIcon(),
            draggable: !readOnly,
            keyboard: false,
          }).addTo(map);
        };
        if (initialPoint) {
          placePoint(L.latLng(initialPoint.lat, initialPoint.lng));
        }

        // در حین رسم محدوده، کلیک‌ها مال ابزار رسم‌اند و پین جابه‌جا نمی‌شود
        let drawing = false;
        map.on(L.Draw.Event.DRAWSTART, () => {
          drawing = true;
        });
        map.on(L.Draw.Event.DRAWSTOP, () => {
          drawing = false;
        });
        if (enablePointPick) {
          map.on("click", (e: L.LeafletEvent) => {
            if (drawing || !e.latlng) return;
            placePoint(e.latlng);
          });
        }

        // در حالت نمایش، ابزار رسم/ویرایش محدوده لازم نیست
        const drawControl = readOnly ? null : new L.Control.Draw({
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
        if (drawControl) map.addControl(drawControl);

        map.on(L.Draw.Event.CREATED, (e) => {
          drawnItems.clearLayers();
          clearRouteLayer();
          if (e.layer) drawnItems.addLayer(e.layer);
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
      locationLayersRef.current = [];
      pointMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
      drawnItemsRef.current = null;
      setLocating(false);
      setReady(false);
    };
  }, [
    apiKey,
    configLoading,
    mapHost,
    initialZone,
    initialCenter,
    initialPoint,
    enablePointPick,
    readOnly,
    t,
    locale,
    drawSampleRoute,
    clearRouteLayer,
  ]);

  function handleConfirm() {
    const drawnItems = drawnItemsRef.current;
    if (!drawnItems) return;
    const layers = drawnItems.getLayers();
    const zone = layers.length > 0 ? layerToZone(layers[0]) : null;
    // لایهٔ رسم‌شدهٔ ناشناخته همچنان خطاست (نه «بدون محدوده»)
    if (layers.length > 0 && !zone) {
      appToast.error(t("admin.catalog.mapZoneRequired"));
      return;
    }
    const point = pointMarkerRef.current?.getLatLng() ?? null;
    // در حالت انتخاب نقطه، فقط پین هم کافی است: محدودهٔ خالی یعنی بدون
    // محدودیت (کل شهر). بیرون از آن حالت، محدوده الزامی است.
    if (!zone && !(enablePointPick && point)) {
      appToast.error(t("admin.catalog.mapZoneRequired"));
      return;
    }
    onConfirm(zone, point ? { lat: point.lat, lng: point.lng } : null);
  }

  function handleClear() {
    drawnItemsRef.current?.clearLayers();
    clearRouteLayer();
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setLocationError(t("admin.catalog.mapLocationUnsupported"));
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const map = mapRef.current;
        if (!map) return;
        const accuracy = Math.max(position.coords.accuracy, 0);
        const latlng = L.latLng(
          position.coords.latitude,
          position.coords.longitude
        );
        locationLayersRef.current.forEach((layer) => layer.remove());
        locationLayersRef.current = [
          L.circle(latlng, {
            radius: Math.max(accuracy, 20),
            color: LOCATION_COLOR,
            weight: 1,
            fillColor: LOCATION_COLOR,
            fillOpacity: 0.1,
          }).addTo(map),
          L.circleMarker(latlng, {
            radius: 7,
            color: "#ffffff",
            weight: 3,
            fillColor: LOCATION_COLOR,
            fillOpacity: 1,
          }).addTo(map),
        ];
        // زوم بر اساس دقت: موقعیت تقریبی را نباید روی یک خیابان بزرگنمایی کرد
        const zoom =
          accuracy <= 100 ? 16 : accuracy <= 500 ? 14 : accuracy <= 2000 ? 12 : 10;
        map.setView(latlng, zoom);
      },
      (error) => {
        setLocating(false);
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? t("admin.catalog.mapLocationDenied")
            : t("admin.catalog.mapLocationError")
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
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
      aria-label={readOnly ? t("admin.shipping.viewOnMap") : t("admin.catalog.mapPickerTitle")}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-white/10">
        <div className="min-w-0">
          {!readOnly && (
            <p className="text-sm font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.catalog.mapPickerTitle")}
            </p>
          )}
          {!readOnly && (
            <p className="text-xs font-dana text-gray-500">
              {t("admin.catalog.mapDrawHint")}
            </p>
          )}
          {routeSummary && (
            <p className="mt-1 text-xs font-dana text-blue-600 dark:text-blue-300">
              {routeSummary}
            </p>
          )}
          {locationError && (
            <p className="mt-1 text-xs font-dana text-red-500">
              {locationError}
            </p>
          )}
          {serviceHint && (
            <p className="mt-1 text-xs font-dana text-amber-700 dark:text-amber-300">
              {serviceHint}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-dana text-zinc-600 transition hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300"
            >
              {t(readOnly ? "common.back" : "common.cancel")}
            </button>
          )}
          {!readOnly && (
          <button
            type="button"
            onClick={handleClear}
            disabled={!ready}
            className="cursor-pointer rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-dana text-zinc-600 transition hover:border-orange-300/50 hover:text-orange-300 disabled:opacity-40 dark:border-white/15 dark:text-gray-300"
          >
            {t("admin.catalog.mapClearZone")}
          </button>
          )}
          {!readOnly && (
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!ready}
            className="cursor-pointer rounded-xl bg-orange-300 px-3 py-1.5 text-xs font-dana-medium text-zinc-800 transition hover:bg-orange-400 disabled:opacity-40 dark:text-zinc-900"
          >
            {t("admin.catalog.mapConfirmZone")}
          </button>
          )}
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
        <div className="relative min-h-[280px] w-full flex-1">
          <div
            ref={(node) => {
              mapHostRef.current = node;
              setMapHost(node);
            }}
            className="absolute inset-0"
          />
          <button
            type="button"
            onClick={handleLocate}
            disabled={!ready || locating}
            title={
              locating
                ? t("admin.catalog.mapLocating")
                : t("admin.catalog.mapLocateMe")
            }
            aria-label={t("admin.catalog.mapLocateMe")}
            aria-busy={locating}
            className="absolute right-3 top-3 z-[1000] flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-lg text-zinc-700 shadow-md transition hover:bg-orange-50 hover:text-orange-500 disabled:cursor-default disabled:opacity-50 dark:border-white/15 dark:bg-zinc-800 dark:text-gray-200 dark:hover:bg-zinc-700"
          >
            <CurrentLocationIcon className={locating ? "animate-pulse" : ""} />
          </button>
        </div>
      )}
    </div>
  );
}
