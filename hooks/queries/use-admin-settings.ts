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
 * min_order_amount / default_locale در بک‌اند CITY کلید تنظیماتی ندارند و ذخیره نمی‌شوند.
 * درگاه پیامک از مسیر جداگانه notification-settings مدیریت می‌شود.
 */
const LABEL_TO_CURRENCY_CODE = Object.fromEntries(
  STORE_CURRENCY_CODES.map((code) => [CURRENCY_UNIT_FA[code], code])
) as Record<string, string>;

function groupedToDto(grouped: GroupedSettings | undefined): SiteSettingsDto {
  const flat = flattenSettings(grouped);
  const text = (key: string): string =>
    flat[key] === null || flat[key] === undefined ? "" : String(flat[key]);
  const num = (key: string, fallback: number): number => {
    const raw = flat[key];
    if (raw === null || raw === undefined || raw === "") return fallback;
    const parsed = Number(String(raw).replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : fallback;
  };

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
    tax_rate: num("tax_rate", 10),
    // پیش فرض ها همان مقادیر config/shipping.php هستند
    payout_courier_share_percent: num("payout_courier_share_percent", 70),
    payout_courier_min_fee: num("payout_courier_min_fee", 30000),
    payout_courier_base_fee: num("payout_courier_base_fee", 0),
    payout_freight_share_percent: num("payout_freight_share_percent", 55),
    payout_freight_min_fee: num("payout_freight_min_fee", 100000),
    payout_freight_base_fee: num("payout_freight_base_fee", 0),
    payout_default_share_percent: num("payout_default_share_percent", 60),
    payout_default_min_fee: num("payout_default_min_fee", 50000),
    payout_default_base_fee: num("payout_default_base_fee", 0),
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
  put("tax_rate", dto.tax_rate);
  put("payout_courier_share_percent", dto.payout_courier_share_percent);
  put("payout_courier_min_fee", dto.payout_courier_min_fee);
  put("payout_courier_base_fee", dto.payout_courier_base_fee);
  put("payout_freight_share_percent", dto.payout_freight_share_percent);
  put("payout_freight_min_fee", dto.payout_freight_min_fee);
  put("payout_freight_base_fee", dto.payout_freight_base_fee);
  put("payout_default_share_percent", dto.payout_default_share_percent);
  put("payout_default_min_fee", dto.payout_default_min_fee);
  put("payout_default_base_fee", dto.payout_default_base_fee);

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

/** تنظیمات و تست store کش (file / redis / database) از پنل ادمین */
export interface CacheSettingsDto {
  store: string;
  configured: string | null;
  stores: string[];
}

export interface CacheTestResult {
  ok: boolean;
  store: string;
  latency_ms: number | null;
  message?: string;
}

export function useAdminCacheSettings() {
  return useQuery({
    queryKey: queryKeys.admin.cacheSettings(),
    queryFn: () =>
      queryFetch<{ data: CacheSettingsDto }>("/backend/admin/cache-settings").then(
        (r) => r.data
      ),
    staleTime: 30 * 1000,
  });
}

export function useTestCacheStore() {
  return useMutation({
    mutationFn: (store: string) =>
      queryFetch<{ data: CacheTestResult }>("/backend/admin/cache-settings/test", {
        method: "POST",
        body: JSON.stringify({ store }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }).then((r) => r.data),
  });
}

export function useUpdateCacheStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (store: string) =>
      queryFetch<{ message?: string }>("/backend/admin/cache-settings", {
        method: "PATCH",
        body: JSON.stringify({ store }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.cacheSettings() });
    },
  });
}

/** تنظیمات درگاه پیامک و پروایدرهای ایمیل (بک‌اند: notification-settings) */
export interface MailProviderDto {
  id: number;
  provider_name: string;
  transport: string | null;
  host: string;
  port: number;
  encryption: string | null;
  username: string;
  from_address: string;
  from_name: string;
  is_default: boolean;
}

export interface NotificationSettingsDto {
  active_sms_gateway: string;
  backup_sms_gateway: string;
  sms_providers: string[];
  mail_providers: string[];
  mail_configs: MailProviderDto[];
}

export interface MailProviderInput {
  provider_name: string;
  host: string;
  port: number;
  encryption: string;
  username: string;
  password: string;
  from_address: string;
  from_name: string;
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: queryKeys.admin.notificationSettings(),
    queryFn: () =>
      queryFetch<{ data: NotificationSettingsDto }>(
        "/backend/admin/notification-settings"
      ).then((r) => r.data),
    staleTime: 30 * 1000,
  });
}

export function useUpdateSmsGateway() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { active_sms_gateway: string; backup_sms_gateway: string }) =>
      queryFetch<{ message?: string }>("/backend/admin/notification-settings/sms", {
        method: "PATCH",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.notificationSettings() });
    },
  });
}

export function useCreateMailProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: MailProviderInput) =>
      queryFetch<{ message?: string }>("/backend/admin/mail-configs", {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.notificationSettings() });
    },
  });
}

export function useSetDefaultMailProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message?: string }>(`/backend/admin/mail-configs/${id}/default`, {
        method: "POST",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.notificationSettings() });
    },
  });
}

export function useDeleteMailProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message?: string }>(`/backend/admin/mail-configs/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.notificationSettings() });
    },
  });
}

export function useTestMailProvider() {
  return useMutation({
    mutationFn: ({ id, to }: { id: number; to: string }) =>
      queryFetch<{ message?: string }>(`/backend/admin/mail-configs/${id}/test`, {
        method: "POST",
        body: JSON.stringify({ to }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
  });
}
