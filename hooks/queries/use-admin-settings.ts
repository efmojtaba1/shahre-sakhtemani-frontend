"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import { CURRENCY_COOKIE } from "@/lib/i18n/cookies";
import {
  CURRENCY_UNIT_FA,
  STORE_CURRENCY_CODES,
} from "@/lib/currency/store-currency";
import { flattenSettings, type GroupedSettings } from "@/lib/store-location";
import type { SiteSettingsDto } from "@/types/site-settings";

/**
 * تنظیمات پنل ادمین در بک‌اند واقعی به‌صورت «کلید → مقدار» (Setting لاراول)
 * ذخیره می‌شود، نه DTO تخت قدیمی. اینجا همان نگاشت یک‌جا انجام می‌شود تا فرم
 * تنظیمات بدون تغییر ظاهر، روی کلیدهای واقعی بخواند/بنویسد:
 *
 *   shop_name        ↔ site_name        (ترجمه‌پذیر)
 *   support_email    ↔ site_email
 *   default_currency ↔ currency_unit    (برچسب فارسی واحد)
 *   contact_phone    ↔ contact_phone
 *   instagram_id     ↔ social_instagram (و تلگرام/واتساپ)
 *   store_address    ↔ store_address    (ترجمه‌پذیر)
 *   working_hours    ↔ working_hours    (ترجمه‌پذیر)
 *   active_payment_provider ↔ gateway_zarinpal_active
 *
 * min_order_amount / default_locale / active_sms_provider در بک‌اند CITY
 * کلید تنظیماتی ندارند و ذخیره نمی‌شوند.
 */
const LABEL_TO_CURRENCY_CODE = Object.fromEntries(
  STORE_CURRENCY_CODES.map((code) => [CURRENCY_UNIT_FA[code], code])
) as Record<string, string>;

function groupedToDto(grouped: GroupedSettings | undefined): SiteSettingsDto {
  const flat = flattenSettings(grouped);
  const text = (key: string): string =>
    flat[key] === null || flat[key] === undefined ? "" : String(flat[key]);

  const currencyLabel = text("currency_unit");
  const currencyCode =
    LABEL_TO_CURRENCY_CODE[currencyLabel] ??
    STORE_CURRENCY_CODES.find((code) => code === currencyLabel) ??
    "IRR";

  return {
    shop_name: text("site_name"),
    support_email: text("site_email"),
    default_locale: "fa",
    default_currency: currencyCode,
    min_order_amount: 0,
    contact_phone: text("contact_phone"),
    instagram_id: text("social_instagram"),
    telegram_id: text("social_telegram"),
    whatsapp_id: text("social_whatsapp"),
    store_address: text("store_address"),
    working_hours: text("working_hours"),
    active_payment_provider:
      text("gateway_zarinpal_active") === "1" ? "zarinpal" : "mock",
    active_sms_provider: "mock",
  };
}

/** DTO فرم → آرایه تنظیمات؛ کلیدهای ترجمه‌پذیر مقدار { fa: ... } می‌گیرند */
function dtoToSettings(dto: Partial<SiteSettingsDto>) {
  const settings: { key: string; value: unknown }[] = [];
  const put = (key: string, value: unknown, translatable = false) => {
    if (value === undefined) return;
    settings.push({ key, value: translatable ? { fa: value } : value });
  };

  put("site_name", dto.shop_name, true);
  put("site_email", dto.support_email);
  if (dto.default_currency) {
    put(
      "currency_unit",
      CURRENCY_UNIT_FA[dto.default_currency] ?? dto.default_currency
    );
  }
  put("contact_phone", dto.contact_phone);
  put("social_instagram", dto.instagram_id);
  put("social_telegram", dto.telegram_id);
  put("social_whatsapp", dto.whatsapp_id);
  put("store_address", dto.store_address, true);
  put("working_hours", dto.working_hours, true);
  if (dto.active_payment_provider !== undefined) {
    put(
      "gateway_zarinpal_active",
      dto.active_payment_provider === "zarinpal" ? "1" : "0"
    );
  }

  return { settings };
}

export function useAdminSettings() {
  return useQuery({
    queryKey: queryKeys.admin.settings(),
    queryFn: () =>
      queryFetch<{ data: GroupedSettings }>("/backend/admin/settings").then(
        (r) => r.data
      ),
    select: groupedToDto,
    staleTime: 60 * 1000,
  });
}

export function useUpdateAdminSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<SiteSettingsDto>) =>
      queryFetch<{ message?: string }>("/backend/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(dtoToSettings(body)),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: (_res, body) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings() });
      qc.invalidateQueries({ queryKey: queryKeys.shop.settings() });
      const code = body.default_currency;
      if (code) {
        document.cookie = `${CURRENCY_COOKIE}=${code};path=/;max-age=31536000`;
      }
    },
  });
}
