"use client";

import { AdminLoadingState, AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  shippingMethodName,
  useAdminShippingMethods,
  useAdminShippingTariffs,
  useSaveShippingTariff,
  type AdminShippingTariff,
  type AdminShippingTariffInput,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, formatMoney, sanitizeNumericInput } from "@/lib/i18n/format";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { isLightShippingType } from "@/lib/admin-shipping-type-label";

const FORM_GRID_CLASS = "grid gap-2 lg:grid-cols-[repeat(4,3fr)]";
const FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 p-3 sm:p-4 dark:border-white/10";
const FORM_BODY_CLASS = "dropdown-scroll min-h-0 flex-1 overflow-y-auto pe-1";
const SELECT_CLASS =
  "h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white ps-4 pe-1.5 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

/**
 * فرم پلهٔ «کارت تعرفهٔ مسافتی» — یک بازهٔ فاصله (کیلومتر) با نرخ‌های
 * پایه/کیلومتر/کیلوگرم/تن و سقف‌ها. جایگزین قانون مسیر شهر×شهر شده است.
 */
type TariffForm = {
  shipping_method_id: string;
  min_km: string;
  max_km: string;
  base_price: number;
  price_per_km: number;
  price_per_kg: number;
  price_per_ton: number;
  min_charge: number;
  loading_fee: number;
  floor_fee: number;
  max_weight_limit: string;
  free_over_amount: number;
  estimated_days: string;
  is_active: boolean;
};

const EMPTY_FORM: TariffForm = {
  shipping_method_id: "",
  min_km: "0",
  max_km: "",
  base_price: 0,
  price_per_km: 0,
  price_per_kg: 0,
  price_per_ton: 0,
  min_charge: 0,
  loading_fee: 0,
  floor_fee: 0,
  max_weight_limit: "",
  free_over_amount: 0,
  estimated_days: "",
  is_active: true,
};

function formFromTariff(tariff: AdminShippingTariff): TariffForm {
  return {
    shipping_method_id: String(tariff.shipping_method_id),
    min_km: String(tariff.min_km),
    max_km: tariff.max_km === null ? "" : String(tariff.max_km),
    base_price: tariff.base_price,
    price_per_km: tariff.price_per_km,
    price_per_kg: tariff.price_per_kg,
    price_per_ton: tariff.price_per_ton,
    min_charge: tariff.min_charge,
    loading_fee: tariff.loading_fee,
    floor_fee: tariff.floor_fee,
    max_weight_limit: tariff.max_weight_limit === null ? "" : String(tariff.max_weight_limit),
    free_over_amount: tariff.free_over_amount ?? 0,
    estimated_days: tariff.estimated_days === null ? "" : String(tariff.estimated_days),
    is_active: tariff.is_active,
  };
}

export interface AdminShippingTariffFormProps {
  mode: "create" | "edit";
  tariffId?: number;
  backHref: string;
}

export function AdminShippingTariffForm({ mode, tariffId, backHref }: AdminShippingTariffFormProps) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const { data: methodsData } = useAdminShippingMethods();
  const methods = methodsData?.methods ?? [];
  const { data: tariffs = [], isLoading } = useAdminShippingTariffs();
  const existing = tariffs.find((tariff) => tariff.id === tariffId) ?? null;
  const saveTariff = useSaveShippingTariff();

  const [form, setForm] = useState<TariffForm | null>(null);
  const [error, setError] = useState("");

  const value: TariffForm = form ?? (mode === "edit" && existing ? formFromTariff(existing) : EMPTY_FORM);

  // نوع روش انتخاب‌شده: برای روش‌های سبک (پست/پیک/حضوری) فیلدهای مخصوص حمل سنگین نمایش داده نمی‌شوند
  const selectedMethod = methods.find((method) => String(method.id) === value.shipping_method_id) ?? null;
  const isLight = isLightShippingType(selectedMethod?.type);
  // نرخ وزنی هر روش یکی است: کامیون/تریلی با «تن» حساب می‌شود، بقیه (پست/پیک/باربری) با «کیلوگرم»
  const usesTonRate = selectedMethod?.type === "truck";

  const setField = <K extends keyof TariffForm>(key: K, next: TariffForm[K]) =>
    setForm((prev) => ({ ...(prev ?? value), [key]: next }));

  function bodyFromForm(): AdminShippingTariffInput | string {
    if (!value.shipping_method_id) return t("admin.shipping.errMethod");

    const minKm = Number(value.min_km);
    if (value.min_km.trim() === "" || Number.isNaN(minKm) || minKm < 0) {
      return t("admin.shipping.errMinKm");
    }
    const maxKm = value.max_km.trim() === "" ? null : Number(value.max_km);
    if (maxKm !== null && (Number.isNaN(maxKm) || maxKm <= minKm)) {
      return t("admin.shipping.errMaxKm");
    }

    // نرخ وزنی پنهان صفر فرستاده می‌شود تا مقدار قبلی بی‌صدا در کرایه جمع نشود
    const pricePerKg = usesTonRate ? 0 : value.price_per_kg;
    const pricePerTon = usesTonRate ? value.price_per_ton : 0;

    if (
      value.base_price <= 0 &&
      value.price_per_km <= 0 &&
      pricePerKg <= 0 &&
      pricePerTon <= 0 &&
      value.min_charge <= 0
    ) {
      return t("admin.shipping.errTariffPrice");
    }

    const optional = (raw: string) => (raw.trim() === "" ? null : Number(raw));

    return {
      shipping_method_id: Number(value.shipping_method_id),
      min_km: minKm,
      max_km: maxKm,
      base_price: value.base_price,
      price_per_km: value.price_per_km,
      price_per_kg: pricePerKg,
      price_per_ton: pricePerTon,
      min_charge: value.min_charge,
      loading_fee: value.loading_fee,
      floor_fee: value.floor_fee,
      max_weight_limit: optional(value.max_weight_limit),
      free_over_amount: value.free_over_amount > 0 ? value.free_over_amount : null,
      estimated_days: optional(value.estimated_days),
      is_active: value.is_active,
    };
  }

/** توست تاییدی (نه هشدار فقط): true یعنی کاربر «تأیید» را زد */
  function confirmToast(message: string, confirmLabel: string, cancelLabel: string): Promise<boolean> {
    return new Promise((resolve) => {
      const id = toast.warn(
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-6">{message}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resolve(true);
                toast.dismiss(id);
              }}
              className="h-8 cursor-pointer rounded-lg border border-orange-300 bg-orange-300/15 px-3 text-xs font-dana text-orange-500 dark:text-orange-200"
            >
              {confirmLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                resolve(false);
                toast.dismiss(id);
              }}
              className="h-8 cursor-pointer rounded-lg border border-gray-200 px-3 text-xs font-dana text-zinc-600 dark:border-white/20 dark:text-gray-300"
            >
              {cancelLabel}
            </button>
          </div>
        </div>,
        { autoClose: false, closeOnClick: false, draggable: false, closeButton: false, icon: false }
      );
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = bodyFromForm();
    if (typeof body === "string") {
      setError(body);
      return;
    }

    // آستانه ارسال رایگان کمتر از هزینه پایه روش: تفاوت از طرف پلتفرم پرداخت می‌شود
    const methodBaseCost = Number(selectedMethod?.base_cost ?? 0);
    if (value.free_over_amount > 0 && methodBaseCost > 0 && value.free_over_amount < methodBaseCost) {
      const proceeds = await confirmToast(
        t("admin.shipping.freeShippingBelowBaseCost", {
          free: formatMoney(value.free_over_amount, locale, t("common.toman")),
          base: formatMoney(methodBaseCost, locale, t("common.toman")),
        }),
        t("common.confirm"),
        t("admin.shipping.cancel")
      );
      if (!proceeds) return;
    }

    setError("");
    try {
      await saveTariff.mutateAsync({ id: mode === "edit" ? (tariffId ?? null) : null, body });
      toast.success(t("admin.shipping.tariffSaved"));
      router.push(backHref);
    } catch (err) {
      // خطاهای سرور (مثل هم‌پوشانی بازه) به‌صورت توست؛ متن فیلد اول از errors
      // خوانده می‌شود چون message بالا عمومی است («داده‌ها معتبر نیست»).
      const apiError = toApiError(err);
      const fieldMessage = apiError.errors
        ? Object.values(apiError.errors).flat().find((message) => !!message)
        : undefined;
      toast.error(fieldMessage ?? apiError.message);
    }
  }

  if (mode === "edit" && isLoading && !existing) {
    return <AdminPanelLoading />;
  }

  if (mode === "edit" && !isLoading && !existing) {
    return <p className="font-dana text-gray-500">{t("admin.shipping.tariffNotFound")}</p>;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {mode === "edit" ? t("admin.shipping.tariffFormEdit") : t("admin.shipping.tariffFormCreate")}
        </h2>
        <Link href={backHref} className={ADMIN_SECONDARY_ACTION_CLASS}>
          <span className="max-lg:hidden">
            <AdminBackIcon />
          </span>
          <span>{t("common.back")}</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className={FORM_PANEL_CLASS}>
        <div className={FORM_BODY_CLASS}>
          <div className={FORM_GRID_CLASS}>
            <label className="flex flex-col gap-1.5">
              <span className={ADMIN_FORM_LABEL_CLASS}>{t("admin.shipping.routeMethod")}</span>
              <SelectMenu
                value={value.shipping_method_id}
                onChange={(next) => setField("shipping_method_id", next)}
                className={SELECT_CLASS}
                options={[
                  { value: "", label: t("admin.shipping.routeMethodPlaceholder") },
                  ...methods.map((method) => ({
                    value: String(method.id),
                    label: `${shippingMethodName(method)}${
                      method.is_active ? "" : t("admin.shipping.inactiveSuffix")
                    }`,
                  })),
                ]}
              />
            </label>

            <Input
              label={t("admin.shipping.minKm")}
              value={ensureDigitsForLocale(value.min_km, locale)}
              onChange={(e) => setField("min_km", sanitizeNumericInput(e.target.value, { allowDecimal: true }))}
              type="text"
              inputMode="decimal"
              dir="ltr"
              compactNumbers
              fillHeight
            />

            <Input
              label={t("admin.shipping.maxKm")}
              value={ensureDigitsForLocale(value.max_km, locale)}
              onChange={(e) => setField("max_km", sanitizeNumericInput(e.target.value, { allowDecimal: true }))}
              type="text"
              inputMode="decimal"
              dir="ltr"
              compactNumbers
              fillHeight
              placeholder={t("admin.shipping.maxKmPlaceholder")}
            />

            <MoneyInput
              label={t("admin.shipping.basePrice")}
              value={value.base_price}
              onChange={(next) => setField("base_price", next)}
              labelAlign="start"
              compact
              showUnitAdornment={false}
              placeholder=""
            />
            <MoneyInput
              label={t("admin.shipping.pricePerKm")}
              value={value.price_per_km}
              onChange={(next) => setField("price_per_km", next)}
              labelAlign="start"
              compact
              showUnitAdornment={false}
              placeholder=""
            />
            {!usesTonRate && (
              <MoneyInput
                label={t("admin.shipping.pricePerKg")}
                value={value.price_per_kg}
                onChange={(next) => setField("price_per_kg", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder=""
              />
            )}
            {usesTonRate && (
              <MoneyInput
                label={t("admin.shipping.pricePerTon")}
                value={value.price_per_ton}
                onChange={(next) => setField("price_per_ton", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder=""
              />
            )}
            <MoneyInput
              label={t("admin.shipping.minCharge")}
              value={value.min_charge}
              onChange={(next) => setField("min_charge", next)}
              labelAlign="start"
              compact
              showUnitAdornment={false}
              placeholder=""
            />
            {!isLight && (
              <MoneyInput
                label={t("admin.shipping.loadingFee")}
                value={value.loading_fee}
                onChange={(next) => setField("loading_fee", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder=""
              />
            )}
            <MoneyInput
              label={t("admin.shipping.floorFee")}
              value={value.floor_fee}
              onChange={(next) => setField("floor_fee", next)}
              labelAlign="start"
              compact
              showUnitAdornment={false}
              placeholder=""
            />

            <Input
              label={t("admin.shipping.estimatedDays")}
              value={ensureDigitsForLocale(value.estimated_days, locale)}
              onChange={(e) => setField("estimated_days", sanitizeNumericInput(e.target.value))}
              type="text"
              inputMode="numeric"
              dir="ltr"
              compactNumbers
              fillHeight
            />

            <div>
              <MoneyInput
                label={t("admin.shipping.freeOver")}
                value={value.free_over_amount}
                onChange={(next) => setField("free_over_amount", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder=""
              />
            </div>

            {/* گروه وضعیت همیشه انتهای ردیف سوم است: در روش‌های سبک
                (پست/پیک/حضوری) دو ستون 3fr (هر دکمه یک ستون)، در بقیه (بدون روش
                انتخاب‌شده و روش‌های سنگین) یک ستون 3fr با دو دکمهٔ نصف. */}
            <div
              className={`flex flex-col gap-1.5 ${
                isLight ? "lg:col-span-2 lg:col-start-3" : "lg:col-span-1 lg:col-start-4"
              }`}
            >
              <span className={ADMIN_FORM_LABEL_CLASS}>{t("admin.shipping.statusLabel")}</span>
              <div className="grid grid-cols-2 items-center gap-1.5" role="group">
                <button
                  type="button"
                  aria-pressed={value.is_active}
                  onClick={() => setField("is_active", true)}
                  className={`h-11 min-w-0 cursor-pointer overflow-hidden rounded-xl border text-sm font-dana whitespace-nowrap transition-colors ${
                    value.is_active
                      ? "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200"
                      : "border-gray-200 text-zinc-600 hover:border-orange-300/50 dark:border-white/20 dark:text-gray-300"
                  }`}
                >
                  {t("admin.shipping.active")}
                </button>
                <button
                  type="button"
                  aria-pressed={!value.is_active}
                  onClick={() => setField("is_active", false)}
                  className={`h-11 min-w-0 cursor-pointer overflow-hidden rounded-xl border text-sm font-dana whitespace-nowrap transition-colors ${
                    !value.is_active
                      ? "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200"
                      : "border-gray-200 text-zinc-600 hover:border-orange-300/50 dark:border-white/20 dark:text-gray-300"
                  }`}
                >
                  {t("admin.shipping.inactive")}
                </button>
              </div>
            </div>
          </div>

          {/* راهنماهای فرم به صورت فهرست: فرمول، حداقل کرایه، هزینهٔ پایه، تأمین‌کننده */}
          <ul className="mt-3 list-disc space-y-1.5 ps-4 text-xs font-dana text-gray-400 dark:text-gray-500">
            <li>
              {t("admin.shipping.tariffHintBase", {
                weight: usesTonRate
                  ? t("admin.shipping.weightTermTon")
                  : t("admin.shipping.weightTermKg"),
                loading: isLight ? "" : t("admin.shipping.loadingTerm"),
              })}
            </li>
            <li>{t("admin.shipping.minChargeHint")}</li>
          </ul>

          {error && <p className="mt-3 text-sm font-dana text-red-500">{error}</p>}
        </div>

        <div className="mt-3 flex shrink-0 flex-col gap-2">
          <button
            type="submit"
            disabled={saveTariff.isPending}
            className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
          >
            {saveTariff.isPending
              ? <AdminLoadingState variant="dots" className="min-h-6" />
              : mode === "edit"
                ? t("common.save")
                : t("admin.shipping.submitTariffCreate")}
          </button>
        </div>
      </form>
    </div>
  );
}
