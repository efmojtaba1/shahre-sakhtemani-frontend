"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import { queryKeys } from "@/lib/query/keys";
import {
  formatCoordinate,
  readStoreLocationSetting,
  storeLocationSettingsPayload,
  type GroupedSettings,
  type StoreLocation,
} from "@/lib/store-location";
import { AdminStoreLocationMapOverlay } from "./AdminStoreLocationMapOverlay";

/**
 * ثبت موقعیت فروشگاه روی نقشه از پنل تنظیمات.
 *
 * ذخیره مستقل از فرم تنظیمات است: مسیر سازگاری ادمین بدنه
 * { settings: [{ key, value }] } می‌خواهد، در حالی که فرم قدیمی DTO تخت می‌فرستد.
 * اینجا فقط دو کلید store_latitude/store_longitude نوشته می‌شوند.
 */
export function AdminStoreLocationSection() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [mapOpen, setMapOpen] = useState(false);
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const locationQuery = useQuery({
    queryKey: queryKeys.admin.settings(),
    queryFn: () =>
      queryFetch<{ data: GroupedSettings }>("/backend/admin/settings").then(
        (r) => r.data
      ),
    select: (data) => readStoreLocationSetting(data),
    staleTime: 60 * 1000,
  });

  const location = locationQuery.data ?? null;

  const saveLocation = useMutation({
    mutationFn: (next: StoreLocation) =>
      queryFetch<{ message?: string }>("/backend/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(storeLocationSettingsPayload(next)),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      setMapOpen(false);
      setMessage({
        kind: "ok",
        text: t("admin.settingsPanel.storeLocationSaved"),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings() });
      queryClient.invalidateQueries({ queryKey: queryKeys.shop.settings() });
    },
    onError: (error) => {
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : t("common.error"),
      });
    },
  });

  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.settingsPanel.storeLocation")}
          </p>
          <p className="mt-0.5 text-xs font-dana text-gray-500">
            {t("admin.settingsPanel.storeLocationHint")}
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          className="text-xs"
          onClick={() => {
            setMessage(null);
            setMapOpen(true);
          }}
        >
          {t("admin.settingsPanel.storeLocationSelect")}
        </Button>
      </div>

      <p
        dir="ltr"
        className="num mt-2 text-left text-xs text-zinc-600 dark:text-gray-300"
      >
        {location
          ? `${formatCoordinate(location.lat)}, ${formatCoordinate(location.lng)}`
          : t("admin.settingsPanel.storeLocationEmpty")}
      </p>

      {message && (
        <p
          className={`mt-1 text-xs font-dana ${
            message.kind === "ok" ? "text-emerald-600" : "text-red-500"
          }`}
        >
          {message.text}
        </p>
      )}

      {mapOpen && (
        <AdminStoreLocationMapOverlay
          initialLocation={location}
          saving={saveLocation.isPending}
          error={
            message?.kind === "error" ? message.text : null
          }
          onConfirm={(next) => saveLocation.mutate(next)}
          onClose={() => setMapOpen(false)}
        />
      )}
    </div>
  );
}
