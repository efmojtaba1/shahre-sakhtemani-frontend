"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { PriceTrendChart } from "@/components/molecules/admin/PriceTrendChart";
import { usePosProductPriceHistory } from "@/hooks/queries/use-admin-product-prices";
import { formatIntegerDigits } from "@/lib/i18n/format";
import { PRICE_TYPE_COLORS, PRICE_TYPE_ORDER } from "@/lib/price-history";
import { generateQrDataUrl } from "@/lib/generate-qr";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import type { PosSearchProduct } from "@/types/pos";

/**
 * مودال اطلاعات محصول در صندوق فروش — با کلیک روی نام محصول در سبد باز می‌شود:
 * تصویر، مشخصات، بالاترین/پایین‌ترین قیمت فروش (بین تنوع‌ها) و سطوح قیمت
 * (هر تنوع با موجودی و قیمت‌های اصلی/فعلی/امانی).
 */
export function AdminPosProductInfoModal({
  product,
  highlightVariationId,
  onPickPrice,
  onClose,
}: {
  product: PosSearchProduct;
  highlightVariationId?: number;
  /** کلیک روی یکی از قیمت‌های تاریخی (بالاترین/پایین‌ترین/آخرین) — درج در فیلد قیمت سبد */
  onPickPrice?: (price: number) => void;
  onClose: () => void;
}) {
  const { t, locale, formatDate } = useLocale();
  const { formatMoney, formatMoneyNoUnit } = useCurrency();

  // تاریخچه قیمت همین محصول (جدول product_price_histories) برای نمودار روند
  const priceHistory = usePosProductPriceHistory(product.id);
  const priceHistoryVariations =
    priceHistory.data?.variations.filter(
      (variation) => Object.keys(variation.series).length > 0
    ) ?? [];
  const priceHistoryChanges = priceHistory.data?.changes ?? [];

  // بستن با Escape
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // کیوآر کد بارکد محصول — بالای متن بارکد نمایش داده می‌شود
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!product.barcode) return;
    let cancelled = false;
    generateQrDataUrl(product.barcode, { size: 128, margin: 1 }).then((url) => {
      if (!cancelled) setQrUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [product.barcode]);

  // آمار تاریخی قیمت فروش واقعی (از بک‌اند) — null یعنی فروشی ثبت نشده
  // هر کارت رنگ پس‌زمینه مناسب خودش را دارد
  const soldStats: Array<{
    label: string;
    value: number | null | undefined;
    cardClass: string;
    labelClass: string;
  }> = [
    {
      label: t("admin.posProductModal.maxPrice"),
      value: product.max_sold_price,
      cardClass: "bg-rose-50 dark:bg-rose-500/10",
      labelClass: "text-rose-600/80 dark:text-rose-300/80",
    },
    {
      label: t("admin.posProductModal.minPrice"),
      value: product.min_sold_price,
      cardClass: "bg-emerald-50 dark:bg-emerald-500/10",
      labelClass: "text-emerald-600/80 dark:text-emerald-300/80",
    },
    {
      label: t("admin.posProductModal.lastSold"),
      value: product.last_sold_price,
      cardClass: "bg-orange-50 dark:bg-orange-500/10",
      labelClass: "text-orange-600/80 dark:text-orange-300/80",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* هدر: تصویر + نام + دسته‌بندی/تامین‌کننده زیر هم + بارکد */}
        <div className="flex shrink-0 items-start gap-3 border-b border-gray-100 p-4 dark:border-white/10">
          {product.main_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={uploadedDisplayUrl(product.main_image)}
              alt={product.name}
              className="h-20 w-20 shrink-0 rounded-xl object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-zinc-800">
              <Icon name="cube" className="h-9 w-9 text-gray-400" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-morabba-medium text-zinc-800 dark:text-white">
              {product.name}
            </h3>
            {product.category_name && (
              <p className="mt-1 truncate text-xs font-dana text-gray-500 dark:text-gray-400">
                {t("admin.posProductModal.category")}:{" "}
                <span className="font-dana-demibold text-zinc-700 dark:text-gray-200">
                  {product.category_name}
                </span>
              </p>
            )}
            {product.supplier_name && (
              <p className="mt-0.5 truncate text-xs font-dana text-gray-500 dark:text-gray-400">
                {t("admin.posProductModal.supplier")}:{" "}
                <span className="font-dana-demibold text-zinc-700 dark:text-gray-200">
                  {product.supplier_name}
                </span>
              </p>
            )}
          </div>
          {/* کیوآر + عدد بارکد — فقط دسکتاپ (در موبایل نمایش داده نمی‌شود) */}
          {product.barcode && (
            <div className="hidden shrink-0 flex-col items-center gap-1 lg:flex">
              {qrUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrUrl}
                  alt="QR"
                  className="h-12 w-12 rounded-md bg-white p-0.5"
                />
              )}
              <p className="max-w-24 truncate text-[11px] font-dana text-gray-400" dir="ltr">
                {product.barcode}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t("admin.posProductModal.close")}
            className="shrink-0 cursor-pointer rounded-lg p-1 text-gray-400 transition hover:text-zinc-700 dark:hover:text-white"
          >
            <Icon name="x-mark" className="h-5 w-5" />
          </button>
        </div>

        {/* آمار تاریخی قیمت فروش واقعی — بیشترین/کمترین/آخرین؛ هر کارت رنگ خودش */}
        <div className="grid shrink-0 grid-cols-3 gap-2 border-b border-gray-100 p-3 dark:border-white/10">
          {soldStats.map((stat) => {
            const pickable = stat.value != null && Boolean(onPickPrice);
            return (
              <button
                key={stat.label}
                type="button"
                disabled={!pickable}
                onClick={() => {
                  if (stat.value != null) onPickPrice?.(stat.value);
                }}
                className={`rounded-xl p-2.5 text-center ${stat.cardClass} ${
                  pickable
                    ? "cursor-pointer transition hover:ring-2 hover:ring-orange-300/60"
                    : "cursor-default"
                }`}
              >
                <span
                  className={`block truncate text-[11px] font-dana ${stat.labelClass}`}
                >
                  {stat.label}
                </span>
                <span className="mt-1 block text-sm font-dana-demibold text-zinc-800 dark:text-white">
                  {stat.value != null ? formatMoney(stat.value) : "—"}
                </span>
              </button>
            );
          })}
        </div>

        {/* سطوح قیمت — هر تنوع با موجودی و قیمت‌ها */}
        <div className="scrollbar-ghost me-1 min-h-0 flex-1 overflow-y-auto p-3">
          <p className="mb-2 text-xs font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.posProductModal.priceLevels")}
          </p>
          {product.variations.length === 0 ? (
            <p className="py-6 text-center text-sm font-dana text-gray-400">
              {t("admin.posProductModal.noVariation")}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {product.variations.map((variation) => {
                const highlighted = variation.id === highlightVariationId;
                const hasDiscount =
                  variation.has_discount && variation.final_price < variation.price;
                return (
                  <div
                    key={variation.id}
                    className={`rounded-xl border p-2.5 ${
                      highlighted
                        ? "border-blue-300/60 bg-blue-50 dark:border-blue-300/30 dark:bg-blue-500/10"
                        : "border-gray-100 dark:border-white/10"
                    }`}
                  >
                    {/* ردیف اول: نام تنوع + بج قیمت فروش (درشت) */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-dana-demibold text-zinc-700 dark:text-white">
                        {variation.name || "تنوع پیش‌فرض"}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 rounded-lg bg-orange-100/70 px-2 py-1 dark:bg-orange-500/15">
                        {hasDiscount && (
                          <span className="text-[11px] font-dana text-gray-400 line-through">
                            {formatMoney(variation.price)}
                          </span>
                        )}
                        <span className="text-lg font-dana-demibold tabular-nums text-orange-600 dark:text-orange-300">
                          {formatMoney(variation.final_price)}
                        </span>
                      </span>
                    </div>
                    {/* ردیف دوم: موجودی + SKU + قیمت امانی */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-dana">
                      <span
                        className={`tabular-nums ${
                          variation.quantity <= 0
                            ? "text-red-500"
                            : "text-gray-500 dark:text-gray-400"
                        }`}
                      >
                        {t("admin.posProductModal.stock")}:{" "}
                        {formatIntegerDigits(variation.quantity, locale)}
                        {product.unit_label ? ` ${product.unit_label}` : ""}
                      </span>
                      {variation.sku && (
                        <span className="text-gray-400">
                          {t("admin.posProductModal.sku")}:{" "}
                          <span dir="ltr">{variation.sku}</span>
                        </span>
                      )}
                      {variation.credit_price !== null && (
                        <span className="text-gray-500 dark:text-gray-400">
                          {t("admin.posProductModal.creditPrice")}:{" "}
                          {formatMoney(variation.credit_price)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* روند تغییر قیمت — همان تاریخچه ثبت‌شده در بک‌اند */}
          <div className="mt-3 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="mb-2 text-xs font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.posProductModal.priceHistory")}
            </p>
            {priceHistory.isLoading ? (
              <p className="py-4 text-center text-xs font-dana text-gray-400">
                {t("admin.posProductModal.priceHistoryLoading")}
              </p>
            ) : priceHistoryVariations.length === 0 ? (
              <p className="py-4 text-center text-xs font-dana text-gray-400">
                {t("admin.posProductModal.priceHistoryEmpty")}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {priceHistoryVariations.map((variation) => (
                  <div
                    key={variation.id}
                    className="rounded-xl border border-gray-100 p-2 dark:border-white/10"
                  >
                    <p className="mb-1 text-[11px] font-dana-demibold text-zinc-600 dark:text-gray-300">
                      {variation.name || "تنوع پیش‌فرض"}
                    </p>
                    {PRICE_TYPE_ORDER.filter(
                      (type) => (variation.series[type]?.length ?? 0) > 0
                    ).map((type) => (
                      <div key={type} className="mt-1">
                        <p className="text-[10px] font-dana text-gray-400">
                          {t(`admin.priceTypes.${type}`)}
                        </p>
                        <PriceTrendChart
                          points={variation.series[type] ?? []}
                          color={PRICE_TYPE_COLORS[type]}
                          formatValue={formatMoneyNoUnit}
                          height={96}
                          className="text-zinc-400"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {priceHistoryChanges.length > 0 && (
              <div className="mt-2 flex flex-col divide-y divide-gray-100 dark:divide-white/10">
                {priceHistoryChanges.slice(0, 5).map((change) => (
                  <div
                    key={change.id}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 py-1 text-[10px] font-dana"
                  >
                    <span className="text-gray-500 dark:text-gray-400">
                      {change.variation_name || "تنوع پیش‌فرض"} ·{" "}
                      {t(`admin.priceTypes.${change.price_type}`)}
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                      <span className="text-gray-400 line-through">
                        {change.old_value != null
                          ? formatMoneyNoUnit(change.old_value)
                          : "—"}
                      </span>
                      <span>←</span>
                      <span className="font-dana-demibold text-zinc-700 dark:text-gray-200">
                        {change.new_value != null
                          ? formatMoneyNoUnit(change.new_value)
                          : "—"}
                      </span>
                    </span>
                    <span className="text-gray-400">
                      {change.created_at ? formatDate(change.created_at) : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
