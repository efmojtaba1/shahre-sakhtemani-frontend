"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import {
  LocationMapPicker,
  type LocationMapPickerLabels,
} from "@/components/molecules/LocationMapPicker";
import type { StoreLocation } from "@/lib/store-location";

export interface AdminStoreLocationMapOverlayProps {
  initialLocation: StoreLocation | null;
  saving?: boolean;
  error?: string | null;
  onConfirm: (location: StoreLocation) => void;
  onClose: () => void;
}

/**
 * انتخاب نقطه موقعیت فروشگاه/انبار روی نقشه نشان در پنل ادمین.
 * منطق نقشه در `LocationMapPicker` مشترک است؛ اینجا فقط متن‌ها ترجمه می‌شوند.
 */
export function AdminStoreLocationMapOverlay({
  initialLocation,
  saving,
  error,
  onConfirm,
  onClose,
}: AdminStoreLocationMapOverlayProps) {
  const { t } = useLocale();

  const labels: LocationMapPickerLabels = {
    title: t("admin.settingsPanel.storeLocationPickerTitle"),
    hint: t("admin.settingsPanel.storeLocationPickerHint"),
    cancel: t("admin.settingsPanel.storeLocationCancel"),
    confirm: t("admin.settingsPanel.storeLocationConfirm"),
    saving: t("admin.saving"),
    empty: t("admin.settingsPanel.storeLocationEmpty"),
    locate: t("admin.catalog.mapLocateMe"),
    locating: t("admin.catalog.mapLocating"),
    locateUnsupported: t("admin.catalog.mapLocationUnsupported"),
    locateDenied: t("admin.catalog.mapLocationDenied"),
    locateError: t("admin.catalog.mapLocationError"),
    accuracy: (m) => t("admin.catalog.mapLocationAccuracy", { m: Math.round(m) }),
    lowAccuracy: (m) => t("admin.catalog.mapLocationLowAccuracy", { m: Math.round(m) }),
    mapLoadError: t("admin.catalog.mapLoadError"),
  };

  return (
    <LocationMapPicker
      initial={initialLocation}
      onConfirm={onConfirm}
      onClose={onClose}
      saving={saving}
      error={error}
      labels={labels}
    />
  );
}
