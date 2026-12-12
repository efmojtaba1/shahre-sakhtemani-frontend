"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStoreLocation } from "@/hooks/queries/use-store-location";
import { ensureNeshanLeaflet } from "@/lib/neshan-map-loader";
import { decodeNeshanPolyline } from "@/lib/neshan-polyline";
import { DEFAULT_STORE_LOCATION } from "@/lib/store-location";
import {
  MAP_PROVIDERS,
  buildProviderNavigation,
  detectMapPlatform,
  providerIcon,
  providerLabel,
  type MapProvider,
} from "@/lib/map-navigation";

const STORE_COLOR = "#f97316";
const USER_COLOR = "#0ea5e9";
const ROUTE_COLOR = "#2563eb";
const STORE_ZOOM = 15;

interface DirectionResponse {
  data?: { polyline?: string; distanceText?: string; durationText?: string };
  error?: string;
}

interface MapConfigResponse {
  webKey?: string;
}

/**
 * نقشه موقعیت فروشگاه در فوتر.
 *
 * - نقشه فقط وقتی وارد viewport شد لود می‌شود (اسکریپت نشان سنگین است).
 * - دسکتاپ: یک دکمه «مسیریابی» که مسیر از موقعیت فعلی کاربر تا فروشگاه را
 *   روی همین نقشه رسم می‌کند.
 * - موبایل: سه دکمه بلد/نشان/گوگل‌مپ؛ اپ نصب‌شده باز می‌شود و در غیر این صورت
 *   صفحه نصب در فروشگاه اپلیکیشن (/go/[app]).
 */
export function StoreLocationMap() {
  const { data: storeLocation } = useStoreLocation();

  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const userLayersRef = useRef<L.Layer[]>([]);
  const storeMarkerRef = useRef<L.CircleMarker | null>(null);

  // اگر مرورگر IntersectionObserver ندارد، همان اول لود کن
  const [visible, setVisible] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined"
  );
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeInfo, setRouteInfo] = useState<string | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  // نقشه را تا نزدیک شدن فوتر به viewport لود نکن
  useEffect(() => {
    const host = hostRef.current;
    if (!host || visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [visible]);

  const store = storeLocation ?? DEFAULT_STORE_LOCATION;

  useEffect(() => {
    if (!visible || mapRef.current) return;

    let cancelled = false;
    (async () => {
      try {
        const configRes = await fetch("/api/admin/neshan/map-config");
        if (!configRes.ok) throw new Error("config");
        const config = (await configRes.json()) as MapConfigResponse;
        const apiKey =
          config.webKey?.trim() ||
          process.env.NEXT_PUBLIC_NESHAN_WEB_KEY?.trim() ||
          "";
        if (!apiKey) throw new Error("key");

        await ensureNeshanLeaflet();
        const host = hostRef.current;
        if (cancelled || !host) return;

        const map = new L.Map(host, {
          key: apiKey,
          maptype: "dreamy",
          poi: false,
          traffic: false,
          scrollWheelZoom: false,
          center: [store.lat, store.lng],
          zoom: STORE_ZOOM,
        });

        storeMarkerRef.current = L.circleMarker(
          L.latLng(store.lat, store.lng),
          {
            radius: 9,
            color: "#ffffff",
            weight: 3,
            fillColor: STORE_COLOR,
            fillOpacity: 1,
          }
        ).addTo(map);

        mapRef.current = map;
        setReady(true);
        setMapError(null);
      } catch {
        if (!cancelled) {
          setMapError("بارگذاری نقشه ناموفق بود؛ اتصال اینترنت را بررسی کنید.");
        }
      }
    })();

    return () => {
      cancelled = true;
      routeLayerRef.current?.remove();
      routeLayerRef.current = null;
      userLayersRef.current.forEach((layer) => layer.remove());
      userLayersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
      storeMarkerRef.current = null;
      setReady(false);
    };
    // موقعیت فروشگاه در effect پایین‌تر به‌روزرسانی می‌شود؛ نباید نقشه را از نو بسازد
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // رسیدن موقعیت واقعی فروشگاه (بعد از لود تنظیمات) → جابه‌جایی نشانگر و مرکز نقشه
  useEffect(() => {
    if (!storeLocation || !mapRef.current) return;
    const latlng = L.latLng(storeLocation.lat, storeLocation.lng);
    storeMarkerRef.current?.setLatLng(latlng);
    mapRef.current.setView(latlng, STORE_ZOOM);
  }, [storeLocation]);

  const drawRoute = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setRouteError(null);
    setRouteInfo(null);
    if (!navigator.geolocation) {
      setRouteError("مرورگر شما از موقعیت مکانی پشتیبانی نمی‌کند.");
      return;
    }

    setRouting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const origin = `${position.coords.latitude},${position.coords.longitude}`;
          const res = await fetch(
            `/api/store/direction?origin=${encodeURIComponent(origin)}`
          );
          const json = (await res.json().catch(() => ({}))) as DirectionResponse;
          if (!res.ok || !json.data?.polyline) {
            throw new Error(json.error ?? "direction");
          }
          const currentMap = mapRef.current;
          if (!currentMap) return;

          routeLayerRef.current?.remove();
          routeLayerRef.current = null;
          userLayersRef.current.forEach((layer) => layer.remove());
          userLayersRef.current = [];

          const latlngs = decodeNeshanPolyline(json.data.polyline).map(
            ([lat, lng]) => L.latLng(lat, lng)
          );
          if (latlngs.length < 2) throw new Error("empty");

          routeLayerRef.current = L.polyline(latlngs, {
            color: ROUTE_COLOR,
            weight: 5,
            opacity: 0.85,
          }).addTo(currentMap);

          userLayersRef.current = [
            L.circleMarker(
              L.latLng(position.coords.latitude, position.coords.longitude),
              {
                radius: 7,
                color: "#ffffff",
                weight: 3,
                fillColor: USER_COLOR,
                fillOpacity: 1,
              }
            ).addTo(currentMap),
          ];

          currentMap.fitBounds(L.latLngBounds(latlngs), { padding: [28, 28] });
          setRouteInfo(
            [json.data.distanceText, json.data.durationText]
              .filter(Boolean)
              .join(" • ")
          );
        } catch {
          setRouteError("مسیر یافت نشد؛ دوباره تلاش کنید.");
        } finally {
          setRouting(false);
        }
      },
      (error) => {
        setRouting(false);
        setRouteError(
          error.code === error.PERMISSION_DENIED
            ? "برای مسیریابی، دسترسی به موقعیت مکانی را در مرورگر فعال کنید."
            : "دریافت موقعیت مکانی شما ناموفق بود."
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  }, []);

  function openProvider(provider: MapProvider) {
    if (!storeLocation) return;
    const navigation = buildProviderNavigation(
      provider,
      storeLocation,
      detectMapPlatform(navigator.userAgent),
      window.location.origin
    );
    window.location.assign(navigation.appUrl);
  }

  return (
    <div className="mb-8 overflow-hidden rounded-2xl">
      <div className="relative h-64 bg-[#e8ecef] md:h-72">
        <div ref={hostRef} className="absolute inset-0" />
        {!ready && !mapError && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
            در حال بارگذاری نقشه…
          </p>
        )}
        {mapError && (
          <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-red-600">
            {mapError}
          </p>
        )}
        {(routeInfo || routeError) && (
          <p
            className={`absolute bottom-3 right-3 z-[500] max-w-[calc(100%-1.5rem)] rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold shadow ${
              routeError ? "text-red-600" : "text-blue-700"
            }`}
          >
            {routeError ?? routeInfo}
          </p>
        )}
      </div>

      <div className="bg-white p-2">
        {/* موبایل: سه دکمه مسیریابی اپ‌ها */}
        <div className="grid grid-cols-3 gap-2 md:hidden">
          {MAP_PROVIDERS.map((provider) => (
            <button
              key={provider}
              type="button"
              onClick={() => openProvider(provider)}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-surface-muted py-2.5 text-[11px] font-bold text-ink-secondary transition-colors hover:bg-field"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={providerIcon(provider)}
                alt=""
                loading="lazy"
                className="size-5 rounded object-contain"
              />
              {providerLabel(provider)}
            </button>
          ))}
        </div>

        {/* دسکتاپ: یک دکمه مسیریابی که مسیر را روی نقشه رسم می‌کند */}
        <div className="hidden justify-center md:flex">
          <button
            type="button"
            onClick={drawRoute}
            disabled={!ready || routing}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-surface-muted px-6 py-2.5 text-xs font-bold text-ink-secondary transition-colors hover:bg-field disabled:cursor-default disabled:opacity-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7m0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5" />
            </svg>
            {routing ? "در حال یافتن مسیر…" : "مسیریابی"}
          </button>
        </div>
      </div>
    </div>
  );
}
