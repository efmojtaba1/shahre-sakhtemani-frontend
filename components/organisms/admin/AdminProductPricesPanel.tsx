"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Icon } from "@/components/atoms/Icon";
import { PriceTrendChart } from "@/components/molecules/admin/PriceTrendChart";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  usePriceEditorSearch,
  useProductPriceHistory,
  useSaveVariationPrices,
  type VariationPricePayload,
} from "@/hooks/queries/use-admin-product-prices";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { formatIntegerDigits, normalizeAmountDigits } from "@/lib/i18n/format";
import { PRICE_TYPE_COLORS, PRICE_TYPE_ORDER } from "@/lib/price-history";
import type {
  PriceEditorProduct,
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
 * تغییر سریع قیمت محصولات + نمودار روند تغییر قیمت.
 *
 * محصول با بارکد/نام/SKU پیدا می‌شود و همه سطوح قیمت تنوع‌ها یک‌جا ذخیره
 * می‌شوند؛ هر تغییر در بک‌اند در history ثبت و همین‌جا نمودار می‌شود.
 */
export function AdminProductPricesPanel() {
  const { t, locale, formatDate } = useLocale();
  const { formatMoneyNoUnit } = useCurrency();

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [selected, setSelected] = useState<PriceEditorProduct | null>(null);
  const [rows, setRows] = useState<Record<number, PriceRow>>({});
  const [days, setDays] = useState(90);
  const [activeVariationId, setActiveVariationId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const searchQuery = usePriceEditorSearch(debounced);
  const saveMutation = useSaveVariationPrices();
  const historyQuery = useProductPriceHistory(selected?.id ?? null, days);

  const results = searchQuery.data ?? [];
  const history = historyQuery.data;

  const activeVariation: PriceHistoryVariation | undefined = useMemo(() => {
    if (!history) return undefined;
    return (
      history.variations.find((item) => item.id === activeVariationId) ??
      history.variations[0]
    );
  }, [history, activeVariationId]);

  function selectProduct(product: PriceEditorProduct) {
    setSelected(product);
    setActiveVariationId(null);
    setRows(
      Object.fromEntries(
        product.variations.map((variation) => [
          variation.id,
          rowFromVariation(variation),
        ])
      )
    );
    setSearch("");
    setDebounced("");
  }

  function setRowField(variationId: number, field: PriceFieldKey, raw: string) {
    const digits = digitsOnly(raw);
    setRows((previous) => ({
      ...previous,
      [variationId]: {
        ...(previous[variationId] ?? {
          price: "",
          sale_price: "",
          wholesale_price: "",
          credit_price: "",
          cost_price: "",
        }),
        [field]: digits,
      },
    }));
  }

  function save() {
    if (!selected) return;

    const missingPrice = selected.variations.some(
      (variation) => !rows[variation.id]?.price
    );
    if (missingPrice) {
      toast.error(t("admin.priceEditor.required"));
      return;
    }

    const variations: VariationPricePayload[] = selected.variations.map(
      (variation) => {
        const row = rows[variation.id] ?? rowFromVariation(variation);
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
      { productId: selected.id, variations },
      {
        onSuccess: () => toast.success(t("admin.priceEditor.saved")),
        onError: () => toast.error(t("admin.priceEditor.saveFailed")),
      }
    );
  }

  const variationLabel = (name: string | null) =>
    name || t("admin.priceEditor.defaultVariation");

  return (
    <div
      className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}
    >
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.priceEditor.title")}
          </h2>
          <p className="mt-1 text-xs font-dana text-gray-500 dark:text-gray-400">
            {t("admin.priceEditor.subtitle")}
          </p>
        </div>
        {selected && (
          <button
            type="button"
            onClick={() => setSelected(null)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("admin.priceEditor.backToResults")}
          </button>
        )}
      </div>

      {!selected && (
        <>
          <AdminPanelSearchBar
            value={search}
            onChange={setSearch}
            placeholder={t("admin.priceEditor.searchPlaceholder")}
            iconPosition="end"
          />

          {debounced === "" ? (
            <p className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm font-dana text-gray-400 dark:border-white/10">
              {t("admin.priceEditor.searchHint")}
            </p>
          ) : searchQuery.isLoading ? (
            <p className="py-6 text-center text-sm font-dana text-gray-400">
              {t("admin.priceEditor.searching")}
            </p>
          ) : results.length === 0 ? (
            <p className="py-6 text-center text-sm font-dana text-gray-400">
              {t("admin.priceEditor.noResults")}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {results.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => selectProduct(product)}
                    className="w-full rounded-2xl border border-gray-100 bg-white p-3 text-start transition hover:border-orange-200 dark:border-white/10 dark:bg-zinc-800/60 dark:hover:border-orange-300/40"
                  >
                    <span className="block text-sm font-dana-demibold text-zinc-700 dark:text-white">
                      {product.name}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-dana text-gray-400">
                      {product.barcode && (
                        <span dir="ltr">{product.barcode}</span>
                      )}
                      <span>
                        {formatIntegerDigits(product.variations.length, locale)}{" "}
                        {t("admin.priceEditor.variationsCount")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {selected && (
        <div className="scrollbar-ghost flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pe-1">
          <div className="rounded-2xl border border-orange-200/60 bg-orange-50/60 p-3 dark:border-orange-300/20 dark:bg-orange-500/10">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-dana-demibold text-zinc-800 dark:text-white">
                  {selected.name}
                </h3>
                {selected.barcode && (
                  <p
                    className="mt-0.5 text-[11px] font-dana text-gray-400"
                    dir="ltr"
                  >
                    {selected.barcode}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t("admin.priceEditor.close")}
                className="shrink-0 cursor-pointer rounded-lg p-1 text-gray-400 transition hover:text-zinc-700 dark:hover:text-white"
              >
                <Icon name="x-mark" className="h-5 w-5" />
              </button>
            </div>
          </div>

          {selected.variations.map((variation) => {
            const row = rows[variation.id] ?? rowFromVariation(variation);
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

                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {PRICE_FIELDS.map((field) => (
                    <label key={field.key} className="flex flex-col gap-1">
                      <span className="text-[11px] font-dana text-gray-500 dark:text-gray-400">
                        {t(`admin.priceEditor.${field.labelKey}`)}
                        {field.required ? " *" : ""}
                      </span>
                      <input
                        dir="ltr"
                        inputMode="numeric"
                        value={groupDigits(row[field.key])}
                        onChange={(event) =>
                          setRowField(
                            variation.id,
                            field.key,
                            event.target.value
                          )
                        }
                        className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-left text-sm font-dana tabular-nums outline-none transition focus:border-orange-300 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:focus:border-orange-300/50"
                      />
                    </label>
                  ))}
                </div>
              </div>
            );
          })}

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
                        height={130}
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
                  {history.changes.slice(0, 10).map((change) => (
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
      )}
    </div>
  );
}
