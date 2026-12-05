"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminMarketPriceProductSearch } from "@/components/molecules/admin/AdminMarketPriceProductSearch";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import {
  useCreateMarketPrice,
  type AdminMarketPriceProductOption,
} from "@/hooks/queries/use-admin-market-prices";

/** مسیر فهرست قیمت روز — مقصد بازگشت بعد از ثبت موفق */
const LIST_HREF = "/admin/market-prices";

/** پیشوند واحد ذخیره‌شده در بک‌اند: «تومان/کیلوگرم» */
const UNIT_PREFIX = "تومان/";

/**
 * ردیف‌های فرم — دو ستون مثل فرم محصول؛ «کالا»، «واحد» و «روند» تمام‌عرض‌اند.
 */
const FORM_GRID_CLASS = "grid gap-2 lg:grid-cols-2";

/** چهار فیلد مبلغ در یک ردیف (موبایل: دو‌به‌دو) */
const MONEY_ROW_CLASS = "grid grid-cols-2 gap-2 lg:col-span-2 lg:grid-cols-4";

/** فیلد خودکار (میانگین) — پس‌زمینهٔ ملایم که فقط‌خواندنی بودن را نشان دهد */
const READONLY_MONEY_INPUT_CLASS =
  "cursor-default bg-gray-50 dark:bg-white/5 text-zinc-500 dark:text-zinc-300";

const FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 p-3 sm:p-4 dark:border-white/10";

const FORM_BODY_CLASS = "dropdown-scroll min-h-0 flex-1 overflow-y-auto pe-1";

const FIELD_CONTROL_HEIGHT_CLASS = "h-11";

/** select هم‌ارتفاع با Input boxed فرم (h-11 + رینگ فوکوس یکسان) */
const SELECT_CLASS =
  `${FIELD_CONTROL_HEIGHT_CLASS} w-full rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 disabled:opacity-60 dark:border-white/20 dark:bg-zinc-800 dark:text-white`;

const EMPTY_FORM = {
  low: 0,
  high: 0,
  avg: 0,
  our_price: 0,
  trend: "" as "" | "up" | "down" | "flat",
};

/**
 * فرم ثبت قیمت امروز بازار — جای مودال قبلی، یک صفحهٔ مستقل با همان زبان بصری
 * فرم ایجاد محصول / فرم روش ارسال: بازگشت در سربرگ و دکمهٔ ثبت تمام‌عرض.
 *
 * چهار فیلد مبلغ در یک ردیف‌اند: پایین‌ترین و بالاترین ورودی کاربر، «میانگین»
 * خودکار و فقط‌خواندنی (میانگین بازه) و «قیمت ما» که خودکار پر می‌شود ولی
 * قابل ویرایش است. فیلد میانگین از ترتیب Tab بیرون است تا تب/Enter از بازه
 * مستقیم به «قیمت ما» برود.
 *
 * بعد از ثبت موفق پیام موفقیت نمایش داده می‌شود و کاربر به فهرست قیمت روز
 * برمی‌گردد.
 */
export function AdminMarketPriceFormPanel() {
  const router = useRouter();
  const create = useCreateMarketPrice();

  const [product, setProduct] = useState<AdminMarketPriceProductOption | null>(null);
  const [unit, setUnit] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  /** کاربر «قیمت ما» را دستی ویرایش کرده — دیگر با تغییر بازه بازنویسی نمی‌شود */
  const [ourPriceEdited, setOurPriceEdited] = useState(false);

  const canSubmit = !!product && form.avg > 0 && !create.isPending;

  /**
   * بازهٔ قیمت تغییر کرد → میانگین خودکار = (پایین‌ترین + بالاترین) / ۲ و
   * «قیمت ما» هم تا وقتی کاربر دستی ویرایشش نکرده با همان میانگین پر می‌شود.
   */
  function updateRange(field: "low" | "high", value: number) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const auto =
        next.low > 0 && next.high > 0
          ? Math.round((next.low + next.high) / 2)
          : 0;
      next.avg = auto;
      if (!ourPriceEdited) next.our_price = auto;
      return next;
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!product) {
      setError("ابتدا کالا را انتخاب کنید");
      return;
    }
    if (!form.avg) {
      setError("پایین‌ترین و بالاترین قیمت را وارد کنید تا میانگین محاسبه شود");
      return;
    }

    setError("");
    try {
      await create.mutateAsync({
        product: product.name,
        unit: unit ? `${UNIT_PREFIX}${unit}` : undefined,
        low: form.low || undefined,
        high: form.high || undefined,
        avg: form.avg,
        our_price: form.our_price || undefined,
        trend: form.trend || undefined,
      });
      toast.success("قیمت امروز ثبت شد");
      router.push(LIST_HREF);
    } catch (err) {
      setError(toApiError(err).message || "ثبت نشد — اطلاعات را بررسی کنید");
    }
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          ثبت قیمت امروز
        </h2>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link href={LIST_HREF} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={FORM_PANEL_CLASS}>
        <div className={FORM_BODY_CLASS}>
          <div className={FORM_GRID_CLASS}>
            <label className="flex flex-col gap-1.5 lg:col-span-2">
              <span className={ADMIN_FORM_LABEL_CLASS}>کالا</span>
              <AdminMarketPriceProductSearch
                selected={product}
                onSelect={(next) => {
                  setProduct(next);
                  // واحد و قیمت‌های کالای قبلی به کالای جدید منتقل نمی‌شوند
                  setUnit("");
                  setForm(EMPTY_FORM);
                  setOurPriceEdited(false);
                }}
                disabled={create.isPending}
              />
            </label>

            <label className="flex flex-col gap-1.5 lg:col-span-2">
              <span className={ADMIN_FORM_LABEL_CLASS}>واحد — از ویژگی‌های محصول</span>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                disabled={!product || product.unit_options.length === 0 || create.isPending}
                className={SELECT_CLASS}
              >
                <option value="">
                  {!product
                    ? "ابتدا کالا را انتخاب کنید"
                    : product.unit_options.length === 0
                      ? "برای این محصول ویژگی ثبت نشده"
                      : "انتخاب واحد"}
                </option>
                {product?.unit_options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <div className={MONEY_ROW_CLASS}>
              <MoneyInput
                label="پایین‌ترین قیمت"
                value={form.low}
                onChange={(next) => updateRange("low", next)}
                labelAlign="start"
                compact
                fillHeight
                showUnitAdornment={false}
                disabled={create.isPending}
              />

              <MoneyInput
                label="بالاترین قیمت"
                value={form.high}
                onChange={(next) => updateRange("high", next)}
                labelAlign="start"
                compact
                fillHeight
                showUnitAdornment={false}
                disabled={create.isPending}
              />

              {/* میانگین خودکار — فقط‌خواندنی و از ترتیب Tab بیرون است تا تب/اینتر
                  مستقیم از بازه به «قیمت ما» برود */}
              <MoneyInput
                label="میانگین قیمت"
                value={form.avg}
                onChange={() => undefined}
                readOnly
                tabIndex={-1}
                aria-readonly
                title="خودکار: میانگین پایین‌ترین و بالاترین قیمت"
                labelAlign="start"
                compact
                fillHeight
                showUnitAdornment={false}
                inputClassName={READONLY_MONEY_INPUT_CLASS}
                disabled={create.isPending}
              />

              <MoneyInput
                label="قیمت ما"
                value={form.our_price}
                onChange={(next) => {
                  setOurPriceEdited(true);
                  setForm((prev) => ({ ...prev, our_price: next }));
                }}
                labelAlign="start"
                compact
                fillHeight
                showUnitAdornment={false}
                disabled={create.isPending}
              />
            </div>

            <label className="flex flex-col gap-1.5 lg:col-span-2">
              <span className={ADMIN_FORM_LABEL_CLASS}>روند</span>
              <select
                value={form.trend}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, trend: e.target.value as typeof form.trend }))
                }
                disabled={create.isPending}
                className={SELECT_CLASS}
              >
                <option value="">خودکار (نسبت به قیمت قبلی)</option>
                <option value="up">▲ صعودی</option>
                <option value="down">▼ نزولی</option>
                <option value="flat">— ثابت</option>
              </select>
            </label>
          </div>

          {error && <p className="mt-3 text-sm font-dana text-red-500">{error}</p>}
        </div>

        <div className="mt-3 flex shrink-0 flex-col gap-2">
          <button
            type="submit"
            disabled={!canSubmit}
            className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
          >
            {create.isPending ? (
              <AdminLoadingState variant="dots" className="min-h-6" />
            ) : (
              "ثبت قیمت امروز"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
