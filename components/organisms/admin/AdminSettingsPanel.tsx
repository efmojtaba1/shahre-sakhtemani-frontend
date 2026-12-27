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
  useAdminCacheSettings,
  useAdminSettings,
  useCreateMailProvider,
  useDeleteMailProvider,
  useNotificationSettings,
  useSetDefaultMailProvider,
  useTestMailProvider,
  useTestCacheStore,
  useUpdateAdminSettings,
  useUpdateCacheStore,
  useUpdateSmsGateway,
  type CacheTestResult,
  type MailProviderInput,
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

/** سه گروه طلب پیک/راننده: نوع ارسال → پیشوند کلید تنظیمات (payout_{type}_{field}) */
const PAYOUT_GROUPS = [
  { key: "payout_courier", labelKey: "payoutCourier" },
  { key: "payout_freight", labelKey: "payoutFreight" },
  { key: "payout_default", labelKey: "payoutDefault" },
] as const;

type PayoutPrefix = (typeof PAYOUT_GROUPS)[number]["key"];
type PayoutField = "share_percent" | "min_fee" | "base_fee";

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
    tax_rate: 0,
    payout_courier_share_percent: 0,
    payout_courier_min_fee: 0,
    payout_courier_base_fee: 0,
    payout_freight_share_percent: 0,
    payout_freight_min_fee: 0,
    payout_freight_base_fee: 0,
    payout_default_share_percent: 0,
    payout_default_min_fee: 0,
    payout_default_base_fee: 0,
  });
  const [message, setMessage] = useState("");

  // تنظیم store کش: مقدار از API خوانده و با الگوی «همگام‌سازی هنگام رندر» ست می‌شود
  const { data: cacheSettings } = useAdminCacheSettings();
  const testCache = useTestCacheStore();
  const updateCache = useUpdateCacheStore();
  const [cacheStore, setCacheStore] = useState("");
  const [cacheResult, setCacheResult] = useState<CacheTestResult | null>(null);
  const [prevCacheStore, setPrevCacheStore] = useState<string | null>(null);
  if (cacheSettings && cacheSettings.store !== prevCacheStore) {
    setPrevCacheStore(cacheSettings.store);
    setCacheStore(cacheSettings.store);
    setCacheResult(null);
  }

  // درگاه پیامک و پروایدرهای ایمیل (مقادیر واقعی از notification-settings)
  const { data: notificationSettings } = useNotificationSettings();
  const updateSms = useUpdateSmsGateway();
  const createMail = useCreateMailProvider();
  const setDefaultMail = useSetDefaultMailProvider();
  const testMail = useTestMailProvider();
  const deleteMail = useDeleteMailProvider();
  const [smsGateway, setSmsGateway] = useState({ active: "log", backup: "log" });
  const [prevSmsGateway, setPrevSmsGateway] = useState<{
    active: string;
    backup: string;
  } | null>(null);
  if (
    notificationSettings &&
    (notificationSettings.active_sms_gateway !== prevSmsGateway?.active ||
      notificationSettings.backup_sms_gateway !== prevSmsGateway?.backup)
  ) {
    setPrevSmsGateway({
      active: notificationSettings.active_sms_gateway,
      backup: notificationSettings.backup_sms_gateway,
    });
    setSmsGateway({
      active: notificationSettings.active_sms_gateway,
      backup: notificationSettings.backup_sms_gateway,
    });
  }
  const emptyMailForm: MailProviderInput = {
    provider_name: "smtp",
    host: "",
    port: 587,
    encryption: "tls",
    username: "",
    password: "",
    from_address: "",
    from_name: "",
  };
  const [showMailForm, setShowMailForm] = useState(false);
  const [mailForm, setMailForm] = useState<MailProviderInput>(emptyMailForm);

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
      (notificationSettings?.sms_providers ?? SMS_PROVIDER_OPTIONS).map(
        (id) => ({
          id,
          name: t(`admin.settingsPanel.smsProviders.${id}`),
        })
      ),
    [t, notificationSettings]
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
      tax_rate: settings.tax_rate,
      payout_courier_share_percent: settings.payout_courier_share_percent,
      payout_courier_min_fee: settings.payout_courier_min_fee,
      payout_courier_base_fee: settings.payout_courier_base_fee,
      payout_freight_share_percent: settings.payout_freight_share_percent,
      payout_freight_min_fee: settings.payout_freight_min_fee,
      payout_freight_base_fee: settings.payout_freight_base_fee,
      payout_default_share_percent: settings.payout_default_share_percent,
      payout_default_min_fee: settings.payout_default_min_fee,
      payout_default_base_fee: settings.payout_default_base_fee,
    });
  }

  /** مقدار یکی از فیلدهای طلب را با کلید ترکیبی عوض می کند */
  function setPayout(prefix: PayoutPrefix, field: PayoutField, value: number) {
    setForm((p) => ({ ...p, [`${prefix}_${field}`]: value }));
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
              <Input
                label={t("admin.settingsPanel.taxRate")}
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="0.01"
                dir="ltr"
                value={String(form.tax_rate)}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    tax_rate: Number(e.target.value) || 0,
                  }))
                }
              />
              <p className="-mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
                {t("admin.settingsPanel.taxRateHint")}
              </p>
              <section className="flex flex-col gap-3 rounded-2xl border border-gray-100 p-3 dark:border-white/10">
                <h3 className="text-sm font-morabba-medium text-zinc-700 dark:text-white">
                  {t("admin.settingsPanel.courierPayout")}
                </h3>
                <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                  {t("admin.settingsPanel.courierPayoutHint")}
                </p>
                {PAYOUT_GROUPS.map((group) => (
                  <div key={group.key} className="flex flex-col gap-2">
                    <p className="text-xs font-dana-medium text-zinc-600 dark:text-zinc-300">
                      {t(`admin.settingsPanel.${group.labelKey}`)}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input
                        label={t("admin.settingsPanel.payoutSharePercent")}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={100}
                        dir="ltr"
                        value={String(form[`${group.key}_share_percent`])}
                        onChange={(e) =>
                          setPayout(
                            group.key,
                            "share_percent",
                            Number(e.target.value) || 0
                          )
                        }
                      />
                      <MoneyInput
                        label={t(
                          "admin.settingsPanel.payoutMinFee",
                          unitVars
                        )}
                        value={form[`${group.key}_min_fee`]}
                        onChange={(value) =>
                          setPayout(group.key, "min_fee", value)
                        }
                      />
                      <MoneyInput
                        label={t(
                          "admin.settingsPanel.payoutBaseFee",
                          unitVars
                        )}
                        value={form[`${group.key}_base_fee`]}
                        onChange={(value) =>
                          setPayout(group.key, "base_fee", value)
                        }
                      />
                    </div>
                  </div>
                ))}
              </section>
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
              <section className="flex flex-col gap-3 rounded-2xl border border-gray-100 p-3 dark:border-white/10">
                <h3 className="text-sm font-morabba-medium text-zinc-700 dark:text-white">
                  {t("admin.settingsPanel.smsGateway")}
                </h3>
                <SearchableSelect
                  label={t("admin.settingsPanel.smsGatewayPrimary")}
                  menuVariant="panel"
                  options={smsOptions}
                  value={
                    smsOptions.find((o) => o.id === smsGateway.active)?.name ??
                    ""
                  }
                  selectedId={smsGateway.active}
                  onChange={(_name, id) =>
                    setSmsGateway((p) => ({
                      ...p,
                      active: id != null ? String(id) : "log",
                    }))
                  }
                  required
                />
                <SearchableSelect
                  label={t("admin.settingsPanel.smsGatewayBackup")}
                  menuVariant="panel"
                  options={smsOptions}
                  value={
                    smsOptions.find((o) => o.id === smsGateway.backup)?.name ??
                    ""
                  }
                  selectedId={smsGateway.backup}
                  onChange={(_name, id) =>
                    setSmsGateway((p) => ({
                      ...p,
                      backup: id != null ? String(id) : "log",
                    }))
                  }
                  required
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={updateSms.isPending}
                    onClick={() => {
                      updateSms
                        .mutateAsync({
                          active_sms_gateway: smsGateway.active,
                          backup_sms_gateway: smsGateway.backup,
                        })
                        .then(() => setMessage(t("common.saved")))
                        .catch((err) =>
                          setMessage(
                            err instanceof Error ? err.message : t("common.error")
                          )
                        );
                    }}
                  >
                    {updateSms.isPending
                      ? t("admin.saving")
                      : t("admin.settingsPanel.smsGatewaySave")}
                  </Button>
                </div>
              </section>

              <section className="flex flex-col gap-3 rounded-2xl border border-gray-100 p-3 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-morabba-medium text-zinc-700 dark:text-white">
                    {t("admin.settingsPanel.mailProviders")}
                  </h3>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowMailForm((v) => !v)}
                  >
                    {t("admin.settingsPanel.mailAdd")}
                  </Button>
                </div>
                {(notificationSettings?.mail_configs ?? []).length === 0 && (
                  <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                    {t("admin.settingsPanel.mailEmpty")}
                  </p>
                )}
                {(notificationSettings?.mail_configs ?? []).map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 px-3 py-2 dark:border-white/10"
                  >
                    <div className="flex flex-col text-xs">
                      <span className="font-morabba-medium text-zinc-700 dark:text-white">
                        {c.provider_name}
                        {c.is_default && (
                          <span className="ms-1 text-emerald-600">
                            ({t("admin.settingsPanel.mailDefault")})
                          </span>
                        )}
                      </span>
                      <span className="text-gray-500" dir="ltr">
                        {c.host}:{c.port} · {c.from_address}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={testMail.isPending}
                        onClick={() => {
                          const to = form.support_email || c.from_address;
                          testMail
                            .mutateAsync({ id: c.id, to })
                            .then(() => setMessage(t("admin.settingsPanel.mailTestSent")))
                            .catch(() =>
                              setMessage(t("admin.settingsPanel.mailTestFailed"))
                            );
                        }}
                      >
                        {testMail.isPending
                          ? t("admin.settingsPanel.mailTesting")
                          : t("admin.settingsPanel.mailTest")}
                      </Button>
                      {!c.is_default && (
                        <>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={setDefaultMail.isPending}
                            onClick={() => setDefaultMail.mutate(c.id)}
                          >
                            {t("admin.settingsPanel.mailSetDefault")}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={deleteMail.isPending}
                            onClick={() => deleteMail.mutate(c.id)}
                          >
                            {t("admin.settingsPanel.mailDelete")}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {showMailForm && (
                  <div className="flex flex-col gap-3">
                    <SearchableSelect
                      label={t("admin.settingsPanel.mailProvider")}
                      menuVariant="panel"
                      options={(notificationSettings?.mail_providers ?? ["smtp"]).map(
                        (id) => ({
                          id,
                          name: t(`admin.settingsPanel.mailProviderNames.${id}`),
                        })
                      )}
                      value={
                        (notificationSettings?.mail_providers ?? ["smtp"]).includes(
                          mailForm.provider_name
                        )
                          ? t(
                              `admin.settingsPanel.mailProviderNames.${mailForm.provider_name}`
                            )
                          : ""
                      }
                      selectedId={mailForm.provider_name}
                      onChange={(_name, id) =>
                        setMailForm((p) => ({
                          ...p,
                          provider_name: id != null ? String(id) : "smtp",
                        }))
                      }
                      required
                    />
                    <Input
                      label={t("admin.settingsPanel.mailHost")}
                      value={mailForm.host}
                      onChange={(e) =>
                        setMailForm((p) => ({ ...p, host: e.target.value }))
                      }
                      required
                    />
                    <Input
                      label={t("admin.settingsPanel.mailPort")}
                      type="number"
                      value={String(mailForm.port)}
                      onChange={(e) =>
                        setMailForm((p) => ({
                          ...p,
                          port: Number(e.target.value) || 0,
                        }))
                      }
                      required
                    />
                    <SearchableSelect
                      label={t("admin.settingsPanel.mailEncryption")}
                      menuVariant="panel"
                      options={["tls", "ssl", "none"].map((id) => ({
                        id,
                        name: id,
                      }))}
                      value={mailForm.encryption}
                      selectedId={mailForm.encryption}
                      onChange={(_name, id) =>
                        setMailForm((p) => ({
                          ...p,
                          encryption: id != null ? String(id) : "tls",
                        }))
                      }
                    />
                    <Input
                      label={t("admin.settingsPanel.mailUsername")}
                      value={mailForm.username}
                      onChange={(e) =>
                        setMailForm((p) => ({ ...p, username: e.target.value }))
                      }
                      required
                    />
                    <Input
                      label={t("admin.settingsPanel.mailPassword")}
                      type="password"
                      value={mailForm.password}
                      onChange={(e) =>
                        setMailForm((p) => ({ ...p, password: e.target.value }))
                      }
                      required
                    />
                    <Input
                      label={t("admin.settingsPanel.mailFromAddress")}
                      type="email"
                      value={mailForm.from_address}
                      onChange={(e) =>
                        setMailForm((p) => ({
                          ...p,
                          from_address: e.target.value,
                        }))
                      }
                      required
                    />
                    <Input
                      label={t("admin.settingsPanel.mailFromName")}
                      value={mailForm.from_name}
                      onChange={(e) =>
                        setMailForm((p) => ({ ...p, from_name: e.target.value }))
                      }
                      required
                    />
                    <Button
                      type="button"
                      disabled={createMail.isPending}
                      onClick={() => {
                        createMail
                          .mutateAsync(mailForm)
                          .then(() => {
                            setShowMailForm(false);
                            setMailForm(emptyMailForm);
                            setMessage(t("common.saved"));
                          })
                          .catch((err) =>
                            setMessage(
                              err instanceof Error
                                ? err.message
                                : t("common.error")
                            )
                          );
                      }}
                    >
                      {createMail.isPending
                        ? t("admin.saving")
                        : t("admin.settingsPanel.mailSave")}
                    </Button>
                  </div>
                )}
              </section>

              <section className="mt-2 flex flex-col gap-3 rounded-2xl border border-gray-100 p-3 dark:border-white/10">
                <h3 className="text-sm font-morabba-medium text-zinc-700 dark:text-white">
                  {t("admin.settingsPanel.cacheStore")}
                </h3>
                <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                  {t("admin.settingsPanel.cacheStoreHint")}
                </p>
                <SearchableSelect
                  label={t("admin.settingsPanel.cacheStoreLabel")}
                  menuVariant="panel"
                  options={(cacheSettings?.stores ?? ["file"]).map((id) => ({
                    id,
                    name: t(`admin.settingsPanel.cacheStores.${id}`),
                  }))}
                  value={
                    (cacheSettings?.stores ?? []).includes(cacheStore)
                      ? t(`admin.settingsPanel.cacheStores.${cacheStore}`)
                      : ""
                  }
                  selectedId={cacheStore}
                  onChange={(_name, id) =>
                    setCacheStore(id != null ? String(id) : "file")
                  }
                  required
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={testCache.isPending || !cacheStore}
                    onClick={() => {
                      setCacheResult(null);
                      testCache
                        .mutateAsync(cacheStore)
                        .then(setCacheResult)
                        .catch(() => setCacheResult(null));
                    }}
                  >
                    {testCache.isPending
                      ? t("admin.settingsPanel.cacheTesting")
                      : t("admin.settingsPanel.cacheTest")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={updateCache.isPending || !cacheStore}
                    onClick={() => {
                      updateCache
                        .mutateAsync(cacheStore)
                        .then(() => setMessage(t("common.saved")))
                        .catch((err) =>
                          setMessage(
                            err instanceof Error ? err.message : t("common.error")
                          )
                        );
                    }}
                  >
                    {updateCache.isPending
                      ? t("admin.saving")
                      : t("admin.settingsPanel.cacheSave")}
                  </Button>
                </div>
                {cacheResult && (
                  <p
                    className={`text-xs leading-5 ${
                      cacheResult.ok ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {cacheResult.ok
                      ? t("admin.settingsPanel.cacheOk", {
                          latency: String(cacheResult.latency_ms ?? "-"),
                        })
                      : (cacheResult.message ??
                        t("admin.settingsPanel.cacheFail"))}
                  </p>
                )}
              </section>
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
