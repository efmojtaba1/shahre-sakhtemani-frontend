"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useMemo, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Textarea } from "@/components/atoms/Textarea";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { Button } from "@/components/atoms/Button";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminStoreLocationSection } from "./AdminStoreLocationSection";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  PAYMENT_PROVIDER_OPTIONS,
  SMS_PROVIDER_OPTIONS,
} from "@/lib/config/integrations";
import {
  useAdminSettings,
  useUpdateAdminSettings,
} from "@/hooks/queries/use-admin-settings";
import {
  STORE_CURRENCY_CODES,
  currencyUnitKey,
} from "@/lib/currency/store-currency";
import type { SiteSettingsDto } from "@/types/site-settings";

const SETTINGS_PAGE_STACK_CLASS =
  "flex min-h-0 max-w-4xl w-full flex-col gap-2 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

const FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";

const TAB_CONTENT_CLASS =
  "dropdown-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-3 lg:overscroll-contain";

const SETTINGS_TAB_ACTIVE_CLASS =
  "bg-orange-300 text-zinc-800 dark:text-zinc-900";

const SETTINGS_TAB_IDLE_CLASS =
  "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400";

const SETTINGS_TABS = [
  { id: 1, labelKey: "admin.settingsPanel.sectionGeneral" },
  { id: 2, labelKey: "admin.settingsPanel.sectionContact" },
  { id: 3, labelKey: "admin.settingsPanel.sectionIntegrations" },
] as const;

const SUBMIT_SETTINGS_BUTTON_CLASS =
  "w-full cursor-pointer rounded-xl bg-orange-300 text-zinc-800 transition-all hover:bg-orange-400 hover:shadow-sm dark:bg-orange-300/90 dark:text-zinc-900 dark:hover:bg-orange-400";

/**
 * تنظیمات عمومی فروشگاه — تب‌بندی خطی مثل فرم محصول
 */
export function AdminSettingsPanel() {
  const { t } = useLocale();
  const { unitVars } = useCurrency();
  const { data: settings, isLoading } = useAdminSettings();
  const update = useUpdateAdminSettings();
  const [activeTab, setActiveTab] = useState(1);

  const [form, setForm] = useState<SiteSettingsDto>({
    shop_name: "",
    support_email: "",
    default_locale: "fa",
    default_currency: "IRR",
    min_order_amount: 0,
    contact_phone: "",
    instagram_id: "",
    telegram_id: "",
    whatsapp_id: "",
    store_address: "",
    working_hours: "",
    active_payment_provider: "mock",
    active_sms_provider: "mock",
  });
  const [message, setMessage] = useState("");

  const currencyOptions = useMemo(
    () =>
      STORE_CURRENCY_CODES.map((code) => ({
        id: code,
        name: t(currencyUnitKey(code)),
      })),
    [t]
  );

  const paymentOptions = useMemo(
    () =>
      PAYMENT_PROVIDER_OPTIONS.map((id) => ({
        id,
        name: t(`admin.settingsPanel.paymentProviders.${id}`),
      })),
    [t]
  );

  const smsOptions = useMemo(
    () =>
      SMS_PROVIDER_OPTIONS.map((id) => ({
        id,
        name: t(`admin.settingsPanel.smsProviders.${id}`),
      })),
    [t]
  );

  // همگام‌سازی فرم با تنظیمات دریافتی — الگوی «تنظیم state هنگام رندر»
  // (به‌جای setState همگام داخل effect). null مقدار سنتینل است تا
  // اولین رندری که settings در دسترس است هم همگام‌سازی شود.
  const [prevSettings, setPrevSettings] = useState<SiteSettingsDto | null>(
    null
  );
  if (settings && settings !== prevSettings) {
    setPrevSettings(settings);
    setForm({
      shop_name: settings.shop_name,
      support_email: settings.support_email,
      default_locale: settings.default_locale,
      default_currency: settings.default_currency,
      min_order_amount: settings.min_order_amount,
      contact_phone: settings.contact_phone ?? "",
      instagram_id: settings.instagram_id ?? "",
      telegram_id: settings.telegram_id ?? "",
      whatsapp_id: settings.whatsapp_id ?? "",
      store_address: settings.store_address ?? "",
      working_hours: settings.working_hours ?? "",
      active_payment_provider: settings.active_payment_provider ?? "mock",
      active_sms_provider: settings.active_sms_provider ?? "mock",
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    try {
      await update.mutateAsync(form);
      setMessage(t("common.saved"));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : t("common.error"));
    }
  }

  if (isLoading && !settings) {
    return <AdminPanelLoading />;
  }

  return (
    <form className={SETTINGS_PAGE_STACK_CLASS} onSubmit={handleSubmit}>
      <h2 className="shrink-0 text-lg font-morabba-medium text-zinc-700 dark:text-white">
        {t("admin.settingsPanel.title")}
      </h2>

      <div className={FORM_PANEL_CLASS}>
        <nav
          className="flex shrink-0 gap-2 px-4 pt-3 pb-0"
          aria-label={t("admin.settingsPanel.formSteps")}
        >
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "step" : undefined}
              className={`flex-1 cursor-pointer rounded-xl py-2 text-center text-sm font-dana-medium transition-all ${
                activeTab === tab.id
                  ? SETTINGS_TAB_ACTIVE_CLASS
                  : SETTINGS_TAB_IDLE_CLASS
              }`}
            >
              {tab.id}. {t(tab.labelKey)}
            </button>
          ))}
        </nav>

        <div className={TAB_CONTENT_CLASS}>
          {activeTab === 1 && (
            <div className="flex flex-col gap-4">
              <Input
                label={t("admin.settingsPanel.shopName")}
                value={form.shop_name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, shop_name: e.target.value }))
                }
              />
              <Input
                label={t("admin.settingsPanel.supportEmail")}
                type="email"
                dir="ltr"
                value={form.support_email}
                onChange={(e) =>
                  setForm((p) => ({ ...p, support_email: e.target.value }))
                }
              />
              <SearchableSelect
                label={t("admin.settingsPanel.defaultCurrency")}
                menuVariant="panel"
                options={currencyOptions}
                value={
                  currencyOptions.find((o) => o.id === form.default_currency)
                    ?.name ?? ""
                }
                selectedId={form.default_currency}
                onChange={(_name, id) =>
                  setForm((p) => ({
                    ...p,
                    default_currency: id != null ? String(id) : "IRR",
                  }))
                }
                required
              />
              <MoneyInput
                label={t("admin.settingsPanel.minOrder", unitVars)}
                placeholder={t(
                  "admin.settingsPanel.minOrderPlaceholder",
                  unitVars
                )}
                value={form.min_order_amount}
                onChange={(min_order_amount) =>
                  setForm((p) => ({ ...p, min_order_amount }))
                }
              />
            </div>
          )}

          {activeTab === 2 && (
            <div className="flex flex-col gap-4">
              <Input
                label={t("admin.settingsPanel.contactPhone")}
                type="tel"
                dir="ltr"
                value={form.contact_phone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, contact_phone: e.target.value }))
                }
              />
              <Input
                label={t("admin.settingsPanel.instagramId")}
                dir="ltr"
                placeholder={t("admin.settingsPanel.instagramPlaceholder")}
                value={form.instagram_id}
                onChange={(e) =>
                  setForm((p) => ({ ...p, instagram_id: e.target.value }))
                }
              />
              <Input
                label={t("admin.settingsPanel.telegramId")}
                dir="ltr"
                placeholder={t("admin.settingsPanel.telegramPlaceholder")}
                value={form.telegram_id}
                onChange={(e) =>
                  setForm((p) => ({ ...p, telegram_id: e.target.value }))
                }
              />
              <Input
                label={t("admin.settingsPanel.whatsappId")}
                dir="ltr"
                placeholder={t("admin.settingsPanel.whatsappPlaceholder")}
                value={form.whatsapp_id}
                onChange={(e) =>
                  setForm((p) => ({ ...p, whatsapp_id: e.target.value }))
                }
              />
              <Textarea
                label={t("admin.settingsPanel.storeAddress")}
                value={form.store_address}
                onChange={(e) =>
                  setForm((p) => ({ ...p, store_address: e.target.value }))
                }
              />
              <Input
                label={t("admin.settingsPanel.workingHours")}
                placeholder={t("admin.settingsPanel.workingHoursPlaceholder")}
                value={form.working_hours}
                onChange={(e) =>
                  setForm((p) => ({ ...p, working_hours: e.target.value }))
                }
              />
              <AdminStoreLocationSection />
            </div>
          )}

          {activeTab === 3 && (
            <div className="flex flex-col gap-4">
              <SearchableSelect
                label={t("admin.settingsPanel.activePaymentProvider")}
                menuVariant="panel"
                options={paymentOptions}
                value={
                  paymentOptions.find(
                    (o) => o.id === form.active_payment_provider
                  )?.name ?? ""
                }
                selectedId={form.active_payment_provider}
                onChange={(_name, id) =>
                  setForm((p) => ({
                    ...p,
                    active_payment_provider:
                      id === "zarinpal" ? "zarinpal" : "mock",
                  }))
                }
                required
              />
              <SearchableSelect
                label={t("admin.settingsPanel.activeSmsProvider")}
                menuVariant="panel"
                options={smsOptions}
                value={
                  smsOptions.find((o) => o.id === form.active_sms_provider)
                    ?.name ?? ""
                }
                selectedId={form.active_sms_provider}
                onChange={(_name, id) =>
                  setForm((p) => ({
                    ...p,
                    active_sms_provider: id === "kavenegar" ? "kavenegar" : "mock",
                  }))
                }
                required
              />
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <Button
            type="submit"
            variant="secondary"
            fullWidth
            disabled={update.isPending}
            className={SUBMIT_SETTINGS_BUTTON_CLASS}
          >
            {update.isPending
              ? t("admin.saving")
              : t("admin.settingsPanel.save")}
          </Button>
          {message && (
            <p className="mt-2 text-center text-sm font-dana text-emerald-600">
              {message}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
