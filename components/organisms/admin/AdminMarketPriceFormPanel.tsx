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
  useAdminMarketPrices,
  useCreateMarketPrice,
  useUpdateMarketPrice,
  type AdminMarketPriceProductOption,
  type AdminMarketPriceRow,
} from "@/hooks/queries/use-admin-market-prices";
import { SelectMenu } from "@/components/molecules/SelectMenu";

/** مسیر فهرست قیمت روز — مقصد بازگشت بعد از ثبت موفق */
const LIST_HREF = "/admin/market-prices";

/** پیشوند واحد ذخیره‌شده در بک‌اند: «تومان/کیلوگرم» */
const UNIT_PREFIX = "تومان/";

/** جداکردن واحد کالا از پیشوند واحد پول — برای پیش‌پر کردن سلکت در حالت ویرایش */
function stripUnitPrefix(unit?: string | null): string {
  if (!unit) return "";
  const trimmed = unit.trim();
  return trimmed.startsWith(UNIT_PREFIX)
    ? trimmed.slice(UNIT_PREFIX.length).trim()
    : trimmed;
}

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

function editFormSeed(row: AdminMarketPriceRow) {
  return {
    low: row.low ?? 0,
    high: row.high ?? 0,
    avg: row.avg ?? 0,
    our_price: row.our_price ?? 0,
    trend: (row.trend ?? "") as "" | "up" | "down" | "flat",
  };
}

/**
 * فرم ثبت قیمت امروز بازار — جای مودال قبلی، یک صفحهٔ مستقل با همان زبان بصری
 * فرم ایجاد محصول / فرم روش ارسال: بازگشت در سربرگ و دکمهٔ ثبت تمام‌عرض.
 *
 * چهار فیلد مبلغ در یک ردیف‌اند: پایین‌ترین و بالاترین ورودی کاربر، «میانگین»
 * خودکار و فقط‌خواندنی (میانگین بازه) و «قیمت ما» که خودکار پر می‌شود ولی
 * قابل ویرایش است. فیلد میانگین از ترتیب Tab بیرون است تا تب/Enter از بازه
 * مستقیم به «قیمت ما» برود.
 *
 * حالت ویرایش (`editingId`): ردیف از فهرست قیمت روز (کش React Query) پیدا و
 * فرم با key بازمونت می‌شود تا state یک‌بار از دادهٔ ردیف ساخته شود — بدون
 * setState در effect.
 *
 * بعد از ثبت موفق پیام موفقیت نمایش داده می‌شود و کاربر به فهرست قیمت روز
 * برمی‌گردد.
 */
export function AdminMarketPriceFormPanel({ editingId }: { editingId?: string }) {
  const isEdit = !!editingId;
  const { data: priceRows = [], isLoading: priceRowsLoading } = useAdminMarketPrices();
  const editing = isEdit
    ? priceRows.find((r) => r.id === Number(editingId))
    : undefined;

  if (isEdit && !editing) {
    if (priceRowsLoading) {
      return (
        <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
          <div className="flex min-h-40 items-center justify-center">
            <AdminLoadingState variant="dots" />
          </div>
        </div>
      );
    }
    return (
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
        <div className="flex min-h-40 flex-col items-center justify-center gap-3">
          <p className="text-sm font-dana text-red-500">قیمت مورد نظر یافت نشد</p>
          <Link href={LIST_HREF} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </Link>
        </div>
      </div>
    );
  }

  // key: با تغییر ردیف ویرایش، فرم از نو با دادهٔ همان ردیف ساخته می‌شود
  return (
    <AdminMarketPriceForm
      key={editing?.id ?? "new"}
      isEdit={isEdit}
      editing={editing ?? null}
    />
  );
}

function AdminMarketPriceForm({
  isEdit,
  editing,
}: {
  isEdit: boolean;
  editing: AdminMarketPriceRow | null;
}) {
  const router = useRouter();
  const create = useCreateMarketPrice();
  const update = useUpdateMarketPrice(editing?.id ?? 0);

  const [product, setProduct] = useState<AdminMarketPriceProductOption | null>(() =>
    editing
      ? {
          id: -1,
          name: editing.product,
          // ویرایش: واحد موجود ردیف به‌عنوان تنها گزینهٔ سلکت پیش‌پر می‌شود
          unit_options: editing.unit ? [stripUnitPrefix(editing.unit)] : [],
        }
      : null
  );
  const [unit, setUnit] = useState(() => (editing ? stripUnitPrefix(editing.unit) : ""));
  const [form, setForm] = useState(() => (editing ? editFormSeed(editing) : EMPTY_FORM));
  const [error, setError] = useState("");
  /** کاربر «قیمت ما» را دستی ویرایش کرده — دیگر با تغییر بازه بازنویسی نمی‌شود */
  const [ourPriceEdited, setOurPriceEdited] = useState(false);

  const anyPending = create.isPending || update.isPending;
  const canSubmit = !!product && form.avg > 0 && !anyPending;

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
      if (isEdit && editing?.id) {
        // ویرایش ردیف ثبت‌شده با شناسه — محصول تغییر نمی‌کند
        await update.mutateAsync({
          unit: unit ? `${UNIT_PREFIX}${unit}` : undefined,
          low: form.low || undefined,
          high: form.high || undefined,
          avg: form.avg,
          our_price: form.our_price || undefined,
          trend: form.trend || undefined,
        });
        toast.success("قیمت ویرایش شد");
      } else {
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
      }
      router.push(LIST_HREF);
    } catch (err) {
      setError(toApiError(err).message || "ثبت نشد — اطلاعات را بررسی کنید");
    }
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {isEdit ? "ویرایش قیمت روز" : "ثبت قیمت امروز"}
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
                  if (isEdit) return;
                  setProduct(next);
                  // واحد و قیمت‌های کالای قبلی به کالای جدید منتقل نمی‌شوند
                  setUnit("");
                  setForm(EMPTY_FORM);
                  setOurPriceEdited(false);
                }}
                disabled={anyPending || isEdit}
              />
            </label>

            <label className="flex flex-col gap-1.5 lg:col-span-2">
              <span className={ADMIN_FORM_LABEL_CLASS}>واحد — از ویژگی‌های محصول</span>
              <SelectMenu
                value={unit}
                onChange={setUnit}
                disabled={!product || product.unit_options.length === 0 || anyPending}
                className={SELECT_CLASS}
                options={[
                  {
                    value: "",
                    label: !product
                      ? "ابتدا کالا را انتخاب کنید"
                      : product.unit_options.length === 0
                        ? "برای این محصول ویژگی ثبت نشده"
                        : "انتخاب واحد",
                  },
                  ...(product?.unit_options.map((option) => ({
                    value: option,
                    label: option,
                  })) ?? []),
                ]}
              />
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
                disabled={anyPending}
              />

              <MoneyInput
                label="بالاترین قیمت"
                value={form.high}
                onChange={(next) => updateRange("high", next)}
                labelAlign="start"
                compact
                fillHeight
                showUnitAdornment={false}
                disabled={anyPending}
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
                disabled={anyPending}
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
                disabled={anyPending}
              />
            </div>

            <label className="flex flex-col gap-1.5 lg:col-span-2">
              <span className={ADMIN_FORM_LABEL_CLASS}>روند</span>
              <SelectMenu
                value={form.trend}
                onChange={(next) =>
                  setForm((prev) => ({ ...prev, trend: next as typeof form.trend }))
                }
                disabled={anyPending}
                className={SELECT_CLASS}
                options={[
                  { value: "", label: "خودکار (نسبت به قیمت قبلی)" },
                  { value: "up", label: "▲ صعودی" },
                  { value: "down", label: "▼ نزولی" },
                  { value: "flat", label: "— ثابت" },
                ]}
              />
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
            {anyPending ? (
              <AdminLoadingState variant="dots" className="min-h-6" />
            ) : isEdit ? (
              "ذخیره تغییرات"
            ) : (
              "ثبت قیمت امروز"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
