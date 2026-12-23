"use client";

import { AdminLoadingState, AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  shippingMethodName,
  useAdminShippingMethods,
  useAdminShippingRoutes,
  useAdminSupplierOptions,
  useSaveShippingRoute,
  type AdminShippingRoute,
  type AdminShippingRouteInput,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, sanitizeNumericInput } from "@/lib/i18n/format";
import { SelectMenu } from "@/components/molecules/SelectMenu";

const FORM_GRID_CLASS = "grid gap-2 lg:grid-cols-[4fr_4fr]";

const FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 p-3 sm:p-4 dark:border-white/10";

const FORM_BODY_CLASS = "dropdown-scroll min-h-0 flex-1 overflow-y-auto pe-1";

const SELECT_CLASS =
  "h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white ps-4 pe-10 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

/**
 * مبالغ عددی نگه داشته می‌شوند (MoneyInput جداکننده هزارگان را خودش می‌سازد)؛
 * فیلدهای وزنی/زمانی رشته‌اند چون ممکن است خالی بمانند.
 */
type RouteForm = {
  shipping_method_id: string;
  /** خالی = نرخ پیش‌فرض پلتفرم؛ پرشده = نرخ اختصاصی همان تأمین‌کننده */
  supplier_id: string;
  from_city_id: number | null;
  to_city_id: number | null;
  base_price: number;
  price_per_kg: number;
  free_over_amount: number;
  max_weight_limit: string;
  estimated_days: string;
  /** تعرفه‌های حمل سنگین/فله و خدمات بارگیری */
  price_per_km: number;
  price_per_ton: number;
  min_charge: number;
  loading_fee: number;
  floor_fee: number;
};

const EMPTY_FORM: RouteForm = {
  shipping_method_id: "",
  supplier_id: "",
  from_city_id: null,
  to_city_id: null,
  base_price: 0,
  price_per_kg: 0,
  free_over_amount: 0,
  max_weight_limit: "",
  estimated_days: "",
  price_per_km: 0,
  price_per_ton: 0,
  min_charge: 0,
  loading_fee: 0,
  floor_fee: 0,
};

function formFromRoute(route: AdminShippingRoute): RouteForm {
  return {
    shipping_method_id: String(route.shipping_method_id),
    supplier_id: route.supplier_id ? String(route.supplier_id) : "",
    from_city_id: route.from_city_id,
    to_city_id: route.to_city_id,
    base_price: route.base_price,
    price_per_kg: route.price_per_kg,
    free_over_amount: route.free_over_amount ?? 0,
    max_weight_limit: route.max_weight_limit === null ? "" : String(route.max_weight_limit),
    estimated_days: route.estimated_days === null ? "" : String(route.estimated_days),
    price_per_km: route.price_per_km ?? 0,
    price_per_ton: route.price_per_ton ?? 0,
    min_charge: route.min_charge ?? 0,
    loading_fee: route.loading_fee ?? 0,
    floor_fee: route.floor_fee ?? 0,
  };
}

/**
 * روش‌هایی که مسیر هم‌شهری دارند: پیک درون‌شهری و تحویل حضوری.
 * بقیه روش‌ها بین‌شهری‌اند و مبدا = مقصد برایشان بی‌معنی است.
 */
const SAME_CITY_METHOD_TYPES = ["courier", "in_person"];

export interface AdminShippingRouteFormProps {
  mode: "create" | "edit";
  routeId?: number;
  backHref: string;
}

/**
 * فرم ایجاد/ویرایش مسیر ارسال — همان قالب فرم روش ارسال و فرم محصول:
 * دو ستون ۴fr، دکمهٔ بازگشت در سربرگ و دکمهٔ ثبت تمام‌عرض.
 */
export function AdminShippingRouteForm({ mode, routeId, backHref }: AdminShippingRouteFormProps) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const { data: methodsData } = useAdminShippingMethods();
  const methods = methodsData?.methods ?? [];
  const { data: suppliers = [] } = useAdminSupplierOptions();
  const { data: routes = [], isLoading } = useAdminShippingRoutes();
  const existing = routes.find((route) => route.id === routeId) ?? null;
  const saveRoute = useSaveShippingRoute();

  const [form, setForm] = useState<RouteForm | null>(null);
  const [error, setError] = useState("");

  const value: RouteForm = form ?? (mode === "edit" && existing ? formFromRoute(existing) : EMPTY_FORM);

  const setField = <K extends keyof RouteForm>(key: K, next: RouteForm[K]) =>
    setForm((prev) => ({ ...(prev ?? value), [key]: next }));

  const selectedMethod = methods.find((method) => String(method.id) === value.shipping_method_id);
  const sameCity = value.from_city_id !== null && value.from_city_id === value.to_city_id;

  function bodyFromForm(): AdminShippingRouteInput | string {
    if (!value.shipping_method_id) return t("admin.shipping.errMethod");
    if (!value.from_city_id || !value.to_city_id) return t("admin.shipping.errCities");
    if (sameCity && selectedMethod?.type && !SAME_CITY_METHOD_TYPES.includes(selectedMethod.type)) {
      return t("admin.shipping.errSameCity");
    }
    if (Number.isNaN(value.base_price) || value.base_price < 0) return t("admin.shipping.errBasePrice");

    const optional = (raw: string) => (raw.trim() === "" ? null : Number(raw));

    return {
      shipping_method_id: Number(value.shipping_method_id),
      supplier_id: value.supplier_id ? Number(value.supplier_id) : null,
      from_city_id: value.from_city_id,
      to_city_id: value.to_city_id,
      base_price: value.base_price,
      price_per_kg: value.price_per_kg,
      free_over_amount: value.free_over_amount > 0 ? value.free_over_amount : null,
      max_weight_limit: optional(value.max_weight_limit),
      estimated_days: optional(value.estimated_days),
      price_per_km: value.price_per_km,
      price_per_ton: value.price_per_ton,
      min_charge: value.min_charge,
      loading_fee: value.loading_fee,
      floor_fee: value.floor_fee,
    };
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = bodyFromForm();
    if (typeof body === "string") {
      setError(body);
      return;
    }

    setError("");
    try {
      await saveRoute.mutateAsync({ id: mode === "edit" ? (routeId ?? null) : null, body });
      toast.success(t("admin.shipping.routeSaved"));
      router.push(backHref);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  if (mode === "edit" && isLoading && !existing) {
    return <AdminPanelLoading />;
  }

  if (mode === "edit" && !isLoading && !existing) {
    return <p className="font-dana text-gray-500">{t("admin.shipping.routeNotFound")}</p>;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {mode === "edit" ? t("admin.shipping.routeFormEdit") : t("admin.shipping.submitRouteCreate")}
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

            <label className="flex flex-col gap-1.5">
              <span className={ADMIN_FORM_LABEL_CLASS}>{t("admin.shipping.routeSupplier")}</span>
              <SelectMenu
                value={value.supplier_id}
                onChange={(next) => setField("supplier_id", next)}
                className={SELECT_CLASS}
                options={[
                  { value: "", label: t("admin.shipping.platformDefault") },
                  ...suppliers.map((supplier) => ({
                    value: String(supplier.id),
                    label: supplier.shop_name ?? `#${supplier.id}`,
                  })),
                ]}
              />
            </label>

            <AdminCityPicker
              label={t("admin.shipping.fromCity")}
              value={value.from_city_id}
              onChange={(id) => setField("from_city_id", id)}
              selectClassName={SELECT_CLASS}
            />

            <AdminCityPicker
              label={t("admin.shipping.toCity")}
              value={value.to_city_id}
              onChange={(id) => setField("to_city_id", id)}
              selectClassName={SELECT_CLASS}
            />

            {/* واحد «تومان» در خودِ لیبل آمده؛ نشان دادنش داخل فیلد تکرار است */}
            <div className="flex flex-col gap-1.5">
              <MoneyInput
                label={t("admin.shipping.basePrice")}
                value={value.base_price}
                onChange={(next) => setField("base_price", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder={t("common.moneyPlaceholderNoUnit")}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <MoneyInput
                label={t("admin.shipping.pricePerKg")}
                value={value.price_per_kg}
                onChange={(next) => setField("price_per_kg", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder={t("common.moneyPlaceholderNoUnit")}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <MoneyInput
                label={t("admin.shipping.freeOver")}
                value={value.free_over_amount}
                onChange={(next) => setField("free_over_amount", next)}
                labelAlign="start"
                compact
                showUnitAdornment={false}
                placeholder={t("common.moneyPlaceholderNoUnit")}
              />
            </div>

            {/* وزن و روز: نمایش با ارقام زبان جاری، state همیشه لاتین */}
            <Input
              label={t("admin.shipping.maxWeightLimit")}
              value={ensureDigitsForLocale(value.max_weight_limit, locale)}
              onChange={(e) =>
                setField(
                  "max_weight_limit",
                  sanitizeNumericInput(e.target.value, { allowDecimal: true })
                )
              }
              type="text"
              inputMode="decimal"
              dir="ltr"
              compactNumbers
              fillHeight
            />

            <Input
              label={t("admin.shipping.estimatedDays")}
              value={ensureDigitsForLocale(value.estimated_days, locale)}
              onChange={(e) =>
                setField("estimated_days", sanitizeNumericInput(e.target.value))
              }
              type="text"
              inputMode="numeric"
              dir="ltr"
              compactNumbers
              fillHeight
            />

            {/* تعرفه‌های حمل سنگین/فله: تناژ، مسافت، حداقل کرایه و خدمات بارگیری.
                برای ارسال سبک صفر می‌مانند و در فرمول قیمت اثری ندارند. */}
            <div className="lg:col-span-2">
              <p className="mb-1.5 text-sm font-dana-medium text-zinc-700 dark:text-white">
                {t("admin.shipping.heavyTariffs")}
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    ["price_per_ton", "admin.shipping.pricePerTon"],
                    ["price_per_km", "admin.shipping.pricePerKm"],
                    ["min_charge", "admin.shipping.minCharge"],
                    ["loading_fee", "admin.shipping.loadingFee"],
                    ["floor_fee", "admin.shipping.floorFee"],
                  ] as const
                ).map(([key, labelKey]) => (
                  <MoneyInput
                    key={key}
                    label={t(labelKey)}
                    value={value[key]}
                    onChange={(next) => setField(key, next)}
                    labelAlign="start"
                    compact
                    showUnitAdornment={false}
                    placeholder={t("common.moneyPlaceholderNoUnit")}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs font-dana text-gray-400 dark:text-gray-500">
                {t("admin.shipping.heavyTariffsHint")}
              </p>
            </div>
          </div>

          <p className="mt-2 text-xs font-dana text-gray-400 dark:text-gray-500">
            {t("admin.shipping.supplierHint")}
          </p>

          {sameCity && (
            <p className="mt-3 rounded-xl bg-orange-300/10 px-3 py-2 text-xs font-dana text-orange-600 dark:text-orange-300">
              {t("admin.shipping.sameCityHint")}
            </p>
          )}

          {error && <p className="mt-3 text-sm font-dana text-red-500">{error}</p>}
        </div>

        <div className="mt-3 flex shrink-0 flex-col gap-2">
          <button
            type="submit"
            disabled={saveRoute.isPending}
            className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
          >
            {saveRoute.isPending
              ? <AdminLoadingState variant="dots" className="min-h-6" />
              : mode === "edit"
                ? t("common.save")
                : t("admin.shipping.submitRouteCreate")}
          </button>
        </div>
      </form>
    </div>
  );
}
