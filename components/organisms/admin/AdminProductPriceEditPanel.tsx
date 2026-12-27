"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { Icon } from "@/components/atoms/Icon";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { PriceTrendChart } from "@/components/molecules/admin/PriceTrendChart";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useProductPriceEditor,
  useProductPriceHistory,
  useSaveVariationPrices,
  type VariationPricePayload,
} from "@/hooks/queries/use-admin-product-prices";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { formatIntegerDigits, normalizeAmountDigits } from "@/lib/i18n/format";
import { PRICE_TYPE_COLORS, PRICE_TYPE_ORDER } from "@/lib/price-history";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import type {
  PriceEditorVariation,
  PriceHistoryVariation,
} from "@/types/product-price";

type PriceFieldKey =
  | "price"
  | "sale_price"
  | "wholesale_price"
  | "credit_price"
  | "cost_price";

type PriceRow = Record<PriceFieldKey, string>;

const PRICE_FIELDS: Array<{
  key: PriceFieldKey;
  labelKey: string;
  required?: boolean;
}> = [
  { key: "price", labelKey: "price", required: true },
  { key: "sale_price", labelKey: "salePrice" },
  { key: "wholesale_price", labelKey: "wholesalePrice" },
  { key: "credit_price", labelKey: "creditPrice" },
  { key: "cost_price", labelKey: "costPrice" },
];

const DAY_OPTIONS = [7, 30, 90, 365];

function rowFromVariation(variation: PriceEditorVariation): PriceRow {
  return {
    price: String(Math.round(Number(variation.price) || 0)),
    sale_price:
      variation.sale_price != null
        ? String(Math.round(Number(variation.sale_price)))
        : "",
    wholesale_price:
      variation.wholesale_price != null
        ? String(Math.round(Number(variation.wholesale_price)))
        : "",
    credit_price:
      variation.credit_price != null
        ? String(Math.round(Number(variation.credit_price)))
        : "",
    cost_price:
      variation.cost_price != null
        ? String(Math.round(Number(variation.cost_price)))
        : "",
  };
}

function digitsOnly(value: string): string {
  return normalizeAmountDigits(value).replace(/\D/g, "");
}

function groupDigits(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function toAmount(value: string): number | null {
  const digits = digitsOnly(value);
  return digits === "" ? null : Number(digits);
}

/**
 * فرم ویرایش قیمت یک محصول: تصویر و مشخصات محصول، همه سطوح قیمت تنوع‌ها و
 * نمودار روند تغییر قیمت در بازه‌های ۷/۳۰/۹۰ روز و یک سال.
 */
export function AdminProductPriceEditPanel({ productId }: { productId: string }) {
  const { t, locale, formatDate } = useLocale();
  const { formatMoneyNoUnit } = useCurrency();

  // فقط ویرایش‌های کاربر نگه داشته می‌شوند؛ مقدار پایه همیشه از آخرین پاسخ سرور می‌آید
  const [edits, setEdits] = useState<Record<number, Partial<PriceRow>>>({});
  const [days, setDays] = useState(90);
  const [activeVariationId, setActiveVariationId] = useState<number | null>(null);

  const productQuery = useProductPriceEditor(productId);
  const product = productQuery.data;
  const saveMutation = useSaveVariationPrices();
  const historyQuery = useProductPriceHistory(Number(productId), days);
  const history = historyQuery.data;

  const activeVariation: PriceHistoryVariation | undefined = useMemo(() => {
    if (!history) return undefined;
    return (
      history.variations.find((item) => item.id === activeVariationId) ??
      history.variations[0]
    );
  }, [history, activeVariationId]);

  function rowFor(variation: PriceEditorVariation): PriceRow {
    return { ...rowFromVariation(variation), ...edits[variation.id] };
  }

  function setRowField(variationId: number, field: PriceFieldKey, raw: string) {
    const digits = digitsOnly(raw);
    setEdits((previous) => ({
      ...previous,
      [variationId]: { ...previous[variationId], [field]: digits },
    }));
  }

  function save() {
    if (!product) return;

    const missingPrice = product.variations.some(
      (variation) => !rowFor(variation).price
    );
    if (missingPrice) {
      toast.error(t("admin.priceEditor.required"));
      return;
    }

    const variations: VariationPricePayload[] = product.variations.map(
      (variation) => {
        const row = rowFor(variation);
        return {
          id: variation.id,
          price: toAmount(row.price) ?? 0,
          sale_price: toAmount(row.sale_price),
          sale_price_starts_at: variation.sale_price_starts_at,
          sale_price_ends_at: variation.sale_price_ends_at,
          wholesale_price: toAmount(row.wholesale_price),
          credit_price: toAmount(row.credit_price),
          cost_price: toAmount(row.cost_price),
        };
      }
    );

    saveMutation.mutate(
      { productId: product.id, variations },
      {
        onSuccess: () => {
          setEdits({});
          toast.success(t("admin.priceEditor.saved"));
        },
        onError: () => toast.error(t("admin.priceEditor.saveFailed")),
      }
    );
  }

  if (productQuery.isLoading) {
    return <AdminPanelLoading />;
  }

  if (!product) {
    return (
      <p className="font-dana text-gray-500">
        {t("admin.productNotFound")}{" "}
        <Link href="/admin/product-prices" className="text-orange-300">
          {t("admin.priceEditor.backToList")}
        </Link>
      </p>
    );
  }

  const variationLabel = (name: string | null) =>
    name || t("admin.priceEditor.defaultVariation");

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-3">
        <h2
          className="flex min-w-0 items-baseline gap-x-2 truncate text-lg font-morabba-medium text-zinc-700 dark:text-white"
          title={`${t("admin.priceEditor.editTitle")}: ${product.name}`}
        >
          <span className="shrink-0">{t("admin.priceEditor.editTitle")}</span>
          <span className="min-w-0 truncate font-dana text-sm font-medium text-zinc-500 max-lg:hidden dark:text-gray-300">
            {product.name}
          </span>
        </h2>
        <Link href="/admin/product-prices" className={ADMIN_SECONDARY_ACTION_CLASS}>
          {t("admin.priceEditor.backToList")}
        </Link>
      </div>

      <div className="scrollbar-ghost flex min-h-0 flex-col gap-3 overflow-y-auto pe-1">
        {/* کارت محصول: تصویر + نام/بارکد/تعداد تنوع */}
        <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 dark:border-white/10 dark:bg-zinc-800/60">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-gray-100 dark:bg-zinc-800">
            {product.main_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={uploadedDisplayUrl(product.main_image)}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Icon name="cube" className="h-8 w-8 text-gray-400" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-dana-demibold text-zinc-800 dark:text-white">
              {product.name}
            </h3>
            {product.barcode && (
              <p className="mt-0.5 text-[11px] font-dana text-gray-400" dir="ltr">
                {product.barcode}
              </p>
            )}
            <p className="mt-0.5 text-[11px] font-dana text-gray-500 dark:text-gray-400">
              {formatIntegerDigits(product.variations.length, locale)}{" "}
              {t("admin.priceEditor.variationsCount")}
            </p>
          </div>
        </div>

        {/* سطوح قیمت هر تنوع */}
        {product.variations.map((variation) => {
          const row = rowFor(variation);
          return (
            <div
              key={variation.id}
              className="rounded-2xl border border-gray-100 bg-white p-3 dark:border-white/10 dark:bg-zinc-800/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
                  {variationLabel(variation.name)}
                </span>
                <span className="flex flex-wrap items-center gap-x-2 text-[11px] font-dana text-gray-400">
                  <span>
                    {t("admin.priceEditor.stock")}:{" "}
                    {formatIntegerDigits(variation.quantity, locale)}
                  </span>
                  {variation.sku && <span dir="ltr">{variation.sku}</span>}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {PRICE_FIELDS.map((field) => (
                  <label key={field.key} className="flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-[11px] font-dana text-gray-500 dark:text-gray-400">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: PRICE_TYPE_COLORS[field.key] }}
                      />
                      {t(`admin.priceEditor.${field.labelKey}`)}
                      {field.required ? " *" : ""}
                    </span>
                    <input
                      dir="ltr"
                      inputMode="numeric"
                      value={groupDigits(row[field.key])}
                      onChange={(event) =>
                        setRowField(variation.id, field.key, event.target.value)
                      }
                      className="h-10 w-full rounded-xl border border-gray-200 bg-white px-2.5 text-left text-sm font-dana tabular-nums outline-none transition focus:border-orange-300 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:focus:border-orange-300/50"
                    />
                  </label>
                ))}
              </div>
            </div>
          );
        })}

        {/* ذخیره در پایین فرم */}
        <button
          type="button"
          onClick={save}
          disabled={saveMutation.isPending}
          className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center disabled:opacity-60`}
        >
          {saveMutation.isPending
            ? t("admin.priceEditor.saving")
            : t("admin.priceEditor.save")}
        </button>

        {/* روند تغییر قیمت */}
        <div className="rounded-2xl border border-gray-100 bg-white p-3 dark:border-white/10 dark:bg-zinc-800/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
              {t("admin.priceEditor.historyTitle")}
            </span>
            <div className="flex items-center gap-1">
              {DAY_OPTIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDays(value)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-dana transition ${
                    days === value
                      ? "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300"
                      : "text-gray-400 hover:text-zinc-700 dark:hover:text-white"
                  }`}
                >
                  {t(`admin.priceEditor.days${value}`)}
                </button>
              ))}
            </div>
          </div>

          {historyQuery.isLoading ? (
            <p className="py-6 text-center text-xs font-dana text-gray-400">
              {t("admin.priceEditor.historyLoading")}
            </p>
          ) : !activeVariation ||
            Object.keys(activeVariation.series).length === 0 ? (
            <p className="py-6 text-center text-xs font-dana text-gray-400">
              {t("admin.priceEditor.historyEmpty")}
            </p>
          ) : (
            <>
              <div className="mt-2 flex flex-wrap gap-1">
                {history?.variations.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveVariationId(item.id)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-dana transition ${
                      item.id === activeVariation.id
                        ? "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-white"
                        : "text-gray-400 hover:text-zinc-700 dark:hover:text-white"
                    }`}
                  >
                    {variationLabel(item.name)}
                  </button>
                ))}
              </div>

              <div className="mt-3 flex flex-col gap-3">
                {PRICE_TYPE_ORDER.filter(
                  (type) => (activeVariation.series[type]?.length ?? 0) > 0
                ).map((type) => (
                  <div key={type}>
                    <p className="mb-1 text-[11px] font-dana text-gray-500 dark:text-gray-400">
                      {t(`admin.priceTypes.${type}`)}
                    </p>
                    <PriceTrendChart
                      points={activeVariation.series[type] ?? []}
                      color={PRICE_TYPE_COLORS[type]}
                      formatValue={formatMoneyNoUnit}
                      height={140}
                      className="text-zinc-400"
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {history && history.changes.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-dana-demibold text-zinc-600 dark:text-gray-300">
                {t("admin.priceEditor.changesTitle")}
              </p>
              <div className="flex flex-col divide-y divide-gray-100 dark:divide-white/10">
                {history.changes.slice(0, 12).map((change) => (
                  <div
                    key={change.id}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 text-[11px] font-dana"
                  >
                    <span className="text-gray-500 dark:text-gray-400">
                      {variationLabel(change.variation_name)} ·{" "}
                      {t(`admin.priceTypes.${change.price_type}`)}
                    </span>
                    <span className="flex items-center gap-1 tabular-nums text-zinc-700 dark:text-gray-200">
                      <span className="text-gray-400 line-through">
                        {change.old_value != null
                          ? formatMoneyNoUnit(change.old_value)
                          : "—"}
                      </span>
                      <span>←</span>
                      <span className="font-dana-demibold">
                        {change.new_value != null
                          ? formatMoneyNoUnit(change.new_value)
                          : "—"}
                      </span>
                    </span>
                    <span className="text-gray-400">
                      {change.created_at ? formatDate(change.created_at) : ""}
                      {change.changed_by_name
                        ? ` · ${change.changed_by_name}`
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
