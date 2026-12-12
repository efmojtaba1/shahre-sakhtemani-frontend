"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureNeshanLeaflet } from "@/lib/neshan-map-loader";
import {
  DEFAULT_STORE_LOCATION,
  formatCoordinate,
  type StoreLocation,
} from "@/lib/store-location";

const PICK_COLOR = "#f97316";
const LOCATION_COLOR = "#0ea5e9";
const PICKER_ZOOM = 16;

interface MapConfigResponse {
  webKey?: string;
}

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
      <path fill="currentColor" d="M12 8.25a3.75 3.75 0 1 0 0 7.5a3.75 3.75 0 0 0 0-7.5" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 1.25a.75.75 0 0 1 .75.75v1.282a8.75 8.75 0 0 1 7.968 7.968H22a.75.75 0 0 1 0 1.5h-1.282a8.75 8.75 0 0 1-7.968 7.968V22a.75.75 0 0 1-1.5 0v-1.282a8.75 8.75 0 0 1-7.968-7.968H2a.75.75 0 0 1 0-1.5h1.282a8.75 8.75 0 0 1 7.968-7.968V2a.75.75 0 0 1 .75-.75M4.75 12a7.25 7.25 0 1 0 14.5 0a7.25 7.25 0 0 0-14.5 0"
        clipRule="evenodd"
      />
    </svg>
  );
}

export interface AdminStoreLocationMapOverlayProps {
  initialLocation: StoreLocation | null;
  saving?: boolean;
  error?: string | null;
  onConfirm: (location: StoreLocation) => void;
  onClose: () => void;
}

/**
 * انتخاب نقطه موقعیت فروشگاه روی نقشه نشان (کلیک روی نقشه یا موقعیت فعلی).
 */
export function AdminStoreLocationMapOverlay({
  initialLocation,
  saving,
  error,
  onConfirm,
  onClose,
}: AdminStoreLocationMapOverlayProps) {
  const { t } = useLocale();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const locationLayersRef = useRef<L.Layer[]>([]);

  const [selected, setSelected] = useState<StoreLocation | null>(initialLocation);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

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
        if (cancelled || !hostRef.current) return;

        const start = initialLocation ?? DEFAULT_STORE_LOCATION;
        const map = new L.Map(host, {
          key: apiKey,
          maptype: "dreamy",
          poi: false,
          traffic: false,
          center: [start.lat, start.lng],
          zoom: initialLocation ? PICKER_ZOOM : 11,
        });

        const marker = L.circleMarker(L.latLng(start.lat, start.lng), {
          radius: 10,
          color: "#ffffff",
          weight: 3,
          fillColor: PICK_COLOR,
          fillOpacity: 1,
        }).addTo(map);
        markerRef.current = marker;

        map.on("click", (event) => {
          if (!event.latlng) return;
          marker.setLatLng(event.latlng);
          setSelected({ lat: event.latlng.lat, lng: event.latlng.lng });
        });

        mapRef.current = map;
        setReady(true);
        setMapError(null);
      } catch {
        if (!cancelled) setMapError(t("admin.catalog.mapLoadError"));
      }
    })();

    return () => {
      cancelled = true;
      markerRef.current = null;
      locationLayersRef.current.forEach((layer) => layer.remove());
      locationLayersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // موقعیت اولیه فقط برای مرکز اولیه است؛ تغییرش نباید نقشه را از نو بسازد
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  function handleLocate() {
    if (!navigator.geolocation) {
      setLocationError(t("admin.catalog.mapLocationUnsupported"));
      return;
    }
    setLocating(true);
    setLocationError(null);
    setAccuracy(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const map = mapRef.current;
        if (!map) return;
        const latlng = L.latLng(
          position.coords.latitude,
          position.coords.longitude
        );
        const accuracyMeters = Math.max(position.coords.accuracy, 0);

        locationLayersRef.current.forEach((layer) => layer.remove());
        locationLayersRef.current = [
          L.circle(latlng, {
            radius: Math.max(accuracyMeters, 20),
            color: LOCATION_COLOR,
            weight: 1,
            fillColor: LOCATION_COLOR,
            fillOpacity: 0.1,
          }).addTo(map),
        ];
        markerRef.current?.setLatLng(latlng);
        setSelected({ lat: latlng.lat, lng: latlng.lng });
        setAccuracy(accuracyMeters);
        const zoom =
          accuracyMeters <= 100 ? 16 : accuracyMeters <= 500 ? 14 : accuracyMeters <= 2000 ? 12 : 10;
        map.setView(latlng, zoom);
      },
      (geoError) => {
        setLocating(false);
        setLocationError(
          geoError.code === geoError.PERMISSION_DENIED
            ? t("admin.catalog.mapLocationDenied")
            : t("admin.catalog.mapLocationError")
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  }

  return (
    <div
      className="fixed inset-0 z-[1200] flex flex-col overflow-hidden bg-white dark:bg-zinc-800"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.settingsPanel.storeLocationPickerTitle")}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-white/10">
        <div className="min-w-0">
          <p className="text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.settingsPanel.storeLocationPickerTitle")}
          </p>
          <p className="text-xs font-dana text-gray-500">
            {t("admin.settingsPanel.storeLocationPickerHint")}
          </p>
          {locationError && (
            <p className="mt-1 text-xs font-dana text-red-500">{locationError}</p>
          )}
          {accuracy !== null && !locationError && (
            <p
              className={`mt-1 text-xs font-dana ${
                accuracy > 500
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-sky-600 dark:text-sky-300"
              }`}
            >
              {accuracy > 500
                ? t("admin.catalog.mapLocationLowAccuracy", { m: Math.round(accuracy) })
                : t("admin.catalog.mapLocationAccuracy", { m: Math.round(accuracy) })}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-dana text-zinc-600 transition hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300"
        >
          {t("admin.settingsPanel.storeLocationCancel")}
        </button>
      </div>

      {mapError ? (
        <p className="flex flex-1 items-center justify-center px-4 text-center text-sm font-dana text-red-500">
          {mapError}
        </p>
      ) : (
        <div className="relative min-h-0 flex-1">
          <div ref={hostRef} className="absolute inset-0" />
          <button
            type="button"
            onClick={handleLocate}
            disabled={!ready || locating}
            title={locating ? t("admin.catalog.mapLocating") : t("admin.catalog.mapLocateMe")}
            aria-label={t("admin.catalog.mapLocateMe")}
            aria-busy={locating}
            className="absolute right-3 top-3 z-[1000] flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-lg text-zinc-700 shadow-md transition hover:bg-orange-50 hover:text-orange-500 disabled:cursor-default disabled:opacity-50 dark:border-white/15 dark:bg-zinc-800 dark:text-gray-200 dark:hover:bg-zinc-700"
          >
            <CurrentLocationIcon className={locating ? "animate-pulse" : ""} />
          </button>
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
        <p dir="ltr" className="num text-xs text-zinc-600 dark:text-gray-300">
          {selected
            ? `${formatCoordinate(selected.lat)}, ${formatCoordinate(selected.lng)}`
            : t("admin.settingsPanel.storeLocationEmpty")}
        </p>
        <div className="flex items-center gap-2">
          {error && <span className="text-xs text-red-500">{error}</span>}
          <button
            type="button"
            onClick={() => selected && onConfirm(selected)}
            disabled={!selected || saving}
            className="cursor-pointer rounded-xl bg-orange-300 px-4 py-1.5 text-xs font-dana-medium text-zinc-800 transition hover:bg-orange-400 disabled:cursor-default disabled:opacity-40 dark:text-zinc-900"
          >
            {saving
              ? t("admin.saving")
              : t("admin.settingsPanel.storeLocationConfirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
