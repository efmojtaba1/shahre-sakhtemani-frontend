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
import { useCarrierServices } from "@/hooks/queries/use-admin-carriers";
import {
  useAdminShippingMethods,
  useCreateShippingMethod,
  useUpdateShippingMethod,
  type AdminShippingMethod,
  type AdminShippingMethodInput,
} from "@/hooks/queries/use-admin-shipping";
import { shippingTypeLabel } from "@/lib/admin-shipping-type-label";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, sanitizeNumericInput } from "@/lib/i18n/format";
import { SelectMenu } from "@/components/molecules/SelectMenu";

/**
 * ردیف‌های فرم روش ارسال — مثل فرم محصول دو ستون ۴fr دارد؛
 * عنوان فارسی و انگلیسی کنار هم می‌نشینند و فقط «توضیحات» تمام‌عرض است.
 */
const FORM_GRID_CLASS = "grid gap-2 lg:grid-cols-[4fr_4fr]";

/**
 * ردیف سه‌ستونهٔ هزینه پایه / حداکثر وزن / وضعیت — تمام‌عرضِ گرید دوستونه؛
 * هر سه فیلد کنار هم و با ارتفاع یکسان دیده می‌شوند.
 */
const THREE_FIELDS_ROW_CLASS = "grid gap-2 lg:col-span-2 lg:grid-cols-3";

const FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 p-3 sm:p-4 dark:border-white/10";

const FORM_BODY_CLASS = "dropdown-scroll min-h-0 flex-1 overflow-y-auto pe-1";

/**
 * برچسب فیلدهای دست‌ساز (select نوع و گروه وضعیت) از فایل مشترک می‌آید تا
 * همیشه دقیقاً هم‌اندازهٔ برچسب `<Input>` باشد (text-sm + font-dana-medium).
 */
const FIELD_LABEL_CLASS = ADMIN_FORM_LABEL_CLASS;

/**
 * ارتفاع قطعی همهٔ کنترل‌های فرم = ۴۴px.
 *
 * علت ریشه‌ای نابرابری ارتفاع: <Input> بدون fillHeight فقط py-2.5 + text-sm است
 * (≈۴۲px) ولی fillHeight کف 2.75rem=۴۴px می‌دهد؛ پس فیلدهای هزینه پایه/حداکثر
 * وزن/وضعیت (که هر سه ۴۴px بودند) کنار فیلدهای ۴۲px کوتاه‌تر دیده می‌شدند.
 * حالا همهٔ فیلدها fillHeight می‌گیرند و select و دکمه‌های وضعیت هم h-11 هستند.
 */
const FIELD_CONTROL_HEIGHT_CLASS = "h-11";

/** select هم‌ارتفاع با Input boxed فرم (h-11 + رینگ فوکوس یکسان) */
const SELECT_CLASS =
  `${FIELD_CONTROL_HEIGHT_CLASS} rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white`;

type MethodForm = {
  code: string;
  type: string;
  base_cost: number;
  max_weight: string;
  carrier_service_id: string;
  is_active: boolean;
  fa_name: string;
  fa_description: string;
  en_name: string;
};

const EMPTY_FORM: MethodForm = {
  code: "",
  type: "",
  base_cost: 0,
  max_weight: "",
  carrier_service_id: "",
  is_active: true,
  fa_name: "",
  fa_description: "",
  en_name: "",
};

function formFromMethod(method: AdminShippingMethod): MethodForm {
  return {
    code: method.code,
    type: method.type ?? "",
    base_cost: method.base_cost ?? 0,
    max_weight: method.max_weight === null ? "" : String(method.max_weight),
    carrier_service_id: method.carrier_service_id === null ? "" : String(method.carrier_service_id),
    is_active: method.is_active,
    fa_name: method.fa?.name ?? "",
    fa_description: method.fa?.description ?? "",
    en_name: method.en?.name ?? "",
  };
}

export interface AdminShippingMethodFormProps {
  mode: "create" | "edit";
  methodId?: number;
  /** آدرس بازگشت (همان فهرست با تب و returnTo اصلی) */
  backHref: string;
}

/**
 * فرم ایجاد/ویرایش روش ارسال — چیدمان و دکمه‌ها هم‌سبک فرم ثبت محصول:
 * بازگشت در سربرگ، دکمهٔ ثبت تمام‌عرض با استایل دکمهٔ فرم محصول.
 */
export function AdminShippingMethodForm({ mode, methodId, backHref }: AdminShippingMethodFormProps) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const { data, isLoading } = useAdminShippingMethods();
  const types = data?.types ?? [];
  const existing = data?.methods.find((method) => method.id === methodId) ?? null;

  const { data: carrierServices = [] } = useCarrierServices();
  const create = useCreateShippingMethod();
  const update = useUpdateShippingMethod();

  const [form, setForm] = useState<MethodForm | null>(null);
  const [error, setError] = useState("");

  // مقدار اولیه: در ویرایش از دادهٔ سرور، در ایجاد با نوع پیش‌فرض؛ بعد از اولین
  // تغییر در state نگه داشته می‌شود تا فیلدها کنترل‌شده بمانند.
  const value: MethodForm =
    form ??
    (mode === "edit" && existing
      ? formFromMethod(existing)
      : { ...EMPTY_FORM, type: mode === "create" ? (types[0]?.value ?? "") : "" });

  const setField = <K extends keyof MethodForm>(key: K, next: MethodForm[K]) =>
    setForm((prev) => ({ ...(prev ?? value), [key]: next }));

  const isSaving = create.isPending || update.isPending;

  function bodyFromForm(): AdminShippingMethodInput | string {
    if (!value.type) return t("admin.shipping.errType");
    if (!value.fa_name.trim()) return t("admin.shipping.errFaName");

    return {
      code: value.code.trim() === "" ? null : value.code.trim(),
      type: value.type,
      base_cost: value.base_cost,
      max_weight: value.max_weight.trim() === "" ? null : Number(value.max_weight),
      carrier_service_id: value.carrier_service_id ? Number(value.carrier_service_id) : null,
      is_active: value.is_active,
      fa: { name: value.fa_name.trim(), description: value.fa_description.trim() || null },
      en: { name: value.en_name.trim() || null, description: null },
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
      if (mode === "edit" && methodId) {
        await update.mutateAsync({ id: methodId, body });
        toast.success(t("admin.shipping.updated"));
      } else {
        await create.mutateAsync(body);
        toast.success(t("admin.shipping.created"));
      }
      router.push(backHref);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  if (mode === "edit" && isLoading && !existing) {
    return <AdminPanelLoading />;
  }

  if (mode === "edit" && !isLoading && !existing) {
    return <p className="font-dana text-gray-500">{t("admin.shipping.methodNotFound")}</p>;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {mode === "edit"
              ? t("admin.shipping.methodFormEdit")
              : t("admin.shipping.submitMethodCreate")}
          </h2>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link href={backHref} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>{t("common.back")}</span>
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={FORM_PANEL_CLASS}>
        <div className={FORM_BODY_CLASS}>
          <div className={FORM_GRID_CLASS}>
            <Input
              label={t("admin.shipping.faName")}
              value={value.fa_name}
              onChange={(e) => setField("fa_name", e.target.value)}
              placeholder={t("admin.shipping.faNamePlaceholder")}
              required
              fillHeight
            />

            <Input
              label={t("admin.shipping.enName")}
              value={value.en_name}
              onChange={(e) => setField("en_name", e.target.value)}
              placeholder="Tipax"
              dir="ltr"
              fillHeight
            />

            <label className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.typeLabel")}</span>
              <SelectMenu
                value={value.type}
                onChange={(next) => setField("type", next)}
                className={SELECT_CLASS}
                options={[
                  { value: "", label: t("admin.shipping.typePlaceholder") },
                  ...types.map((type) => ({
                    value: type.value,
                    label: shippingTypeLabel(t, type.value, type.label),
                  })),
                ]}
              />
            </label>

            {/* درگاه شرکت حمل: اگر انتخاب شود، بوکینگ مرسولات این روش از همین
                سرویس استفاده می‌کند؛ خالی یعنی ارسال دستی. */}
            <label className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.carrierService")}</span>
              <SelectMenu
                value={value.carrier_service_id}
                onChange={(next) => setField("carrier_service_id", next)}
                className={SELECT_CLASS}
                options={[
                  { value: "", label: t("admin.shipping.carrierServiceNone") },
                  ...carrierServices
                    .filter((service) => service.is_active)
                    .map((service) => ({
                      value: String(service.id),
                      label: `${service.account_name} — ${service.name}`,
                    })),
                ]}
              />
            </label>

            {/* کد: fillHeight تا ارتفاع فیلد دقیقاً ۴۴px و هم‌اندازهٔ بقیهٔ ردیف‌ها
                بماند (بدون آن ۴۲px می‌شد و ردیف پایین‌تر/کوتاه‌تر دیده می‌شد) */}
            <Input
              label={t("admin.shipping.code")}
              value={value.code}
              onChange={(e) => setField("code", e.target.value)}
              placeholder="tipax"
              dir="ltr"
              fillHeight
            />

            {/* هزینه پایه، حداکثر وزن و وضعیت روش — یک ردیف سه‌ستونهٔ تمام‌عرض */}
            <div className={THREE_FIELDS_ROW_CLASS}>
              {/* بدون wrapper اضافه: خودِ MoneyInput مستقیم فرزند گرید است تا
                  fillHeight واقعاً به ارتفاع ردیف کشیده شود. واحد پول (تومان)
                  داخل/کنار فیلد نمایش داده نمی‌شود — در لیبل فیلد آمده است. */}
              <MoneyInput
                label={t("admin.shipping.baseCost")}
                value={value.base_cost}
                onChange={(next) => setField("base_cost", next)}
                labelAlign="start"
                compact
                fillHeight
                showUnitAdornment={false}
              />

              {/* وزن: نمایش با ارقام زبان جاری، state همیشه لاتین */}
              <Input
                label={t("admin.shipping.maxWeight")}
                value={ensureDigitsForLocale(value.max_weight, locale)}
                onChange={(e) =>
                  setField("max_weight", sanitizeNumericInput(e.target.value, { allowDecimal: true }))
                }
                type="text"
                inputMode="decimal"
                dir="ltr"
                compactNumbers
                fillHeight
              />

              {/* وضعیت روش — دو دکمهٔ انتخاب وضعیت داخل فرم (بدون کنترل در هدر).
                  برچسب با همان تگ و همان کلاسِ برچسب <Input> رندر می‌شود تا اندازه و
                  وزن فونتش دقیقاً با بقیهٔ لیبل‌های فرم یکی باشد. */}
              <div className="flex flex-col gap-1.5">
                <span id="shipping-method-status-label" className={`${FIELD_LABEL_CLASS} text-start`}>
                  {t("admin.shipping.statusLabel")}
                </span>
                <div
                  className="grid grid-cols-2 items-center gap-1.5"
                  role="group"
                  aria-labelledby="shipping-method-status-label"
                >
                  <button
                    type="button"
                    aria-pressed={value.is_active}
                    onClick={() => setField("is_active", true)}
                    className={`${FIELD_CONTROL_HEIGHT_CLASS} min-w-0 cursor-pointer overflow-hidden rounded-xl border text-sm font-dana whitespace-nowrap transition-colors ${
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
                    className={`${FIELD_CONTROL_HEIGHT_CLASS} min-w-0 cursor-pointer overflow-hidden rounded-xl border text-sm font-dana whitespace-nowrap transition-colors ${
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

            {/* توضیحات تنها فیلد تمام‌عرض است؛ بقیه دو ستون ۴fr */}
            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <Input
                label={t("admin.shipping.faDescription")}
                value={value.fa_description}
                onChange={(e) => setField("fa_description", e.target.value)}
                placeholder={t("admin.shipping.faDescriptionPlaceholder")}
                fillHeight
              />
            </div>

          </div>

          {error && <p className="mt-3 text-sm font-dana text-red-500">{error}</p>}
        </div>

        <div className="mt-3 flex shrink-0 flex-col gap-2">
          <button type="submit" disabled={isSaving} className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}>
            {isSaving
              ? <AdminLoadingState variant="dots" className="min-h-6" />
              : mode === "edit"
                ? t("common.save")
                : t("admin.shipping.submitMethodCreate")}
          </button>
        </div>
      </form>
    </div>
  );
}
