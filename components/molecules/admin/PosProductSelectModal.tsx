"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { cn } from "@/lib/utils";
import type { PosSearchProduct, PosProductVariation } from "@/types/pos";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

export interface PosProductSelectModalProps {
  open: boolean;
  products: PosSearchProduct[];
  onClose: () => void;
  /** محصول + تنوع انتخاب‌شده — سبد خرید فراخوانی می‌کند */
  onSelect: (product: PosSearchProduct, variationId?: number) => void;
}

/**
 * مودال انتخاب محصول — الگوی استاندارد پروژه (AdminOrderTrackingModal):
 * - overlay + portal روی document.body
 * - هدر با AdminBackIcon + عنوان
 * - اسکن بارکد/QR از طریق AdminBarcodeScanButton (دکمه گوشی یا بارکدخوان سخت‌افزاری)
 * - لیست محصولات/تنوع‌ها شبیه ردیف فاکتور حسابداری
 */
export function PosProductSelectModal({
  open,
  products,
  onClose,
  onSelect,
}: PosProductSelectModalProps) {
  const { t } = useLocale();
  const { formatMoney } = useCurrency();
  const [mounted, setMounted] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  useEffect(() => setMounted(true), []);

  const handleOverlay = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).dataset.overlay === "pos-product") onClose();
  };

  const handleScan = (value: string) => {
    setModalSearch(value);
  };

  // فیلتر محصولات بر اساس نام، بارکد یا دسته‌بندی
  const filtered = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      if (p.name?.toLowerCase().includes(q)) return true;
      if (p.barcode && p.barcode.includes(q)) return true;
      if (p.category_name?.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [products, modalSearch]);

  if (!mounted || !open) return null;

  function addToCartFromModal(product: PosSearchProduct | undefined) {
    if (!product) return;
    const variation = product.variations[0];
    onSelect(product, variation?.id);
    onClose();
  }

  return createPortal(
    <div
      data-overlay="pos-product"
      onClick={handleOverlay}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-2"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.posProductModal.title")}
    >
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl dark:border-white/10 dark:bg-zinc-900">
        {/* ── Header ── */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3
            id="pos-product-modal-title"
            className="font-dana-demibold text-sm text-zinc-700 dark:text-white"
          >
            {t("admin.posProductModal.title")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
            {t("admin.posProductModal.close")}
          </button>
        </div>

        <div className="flex min-h-0 flex-col p-4">
          {/* ─-- نوار جستجوی داخلی مودال با آیکون بارکد سمت چپ ─-- */}
          <div className="relative mb-3">
            <AdminBarcodeScanButton
              size="md"
              onScan={handleScan}
              className="absolute start-2 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              value={modalSearch}
              onChange={(e) => setModalSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered.length > 0) {
                  e.preventDefault();
                  addToCartFromModal(filtered[0]);
                }
              }}
              placeholder={t("admin.posSearchPlaceholder")}
              className="h-10 w-full rounded-xl border border-gray-200 bg-white ps-12 pe-3 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300/60 dark:border-white/10 dark:bg-zinc-800 dark:text-white dark:focus:border-orange-300/50"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              {modalSearch ? t("admin.posNoResults") : t("admin.posProductModal.empty")}
            </p>
          ) : (
            <div className="h-[50vh] max-h-[32rem] min-h-[10rem]">
              <AdminListWithScrollbarRail
                contentKey={`${modalSearch}-${filtered.map((product) => product.id).join(",")}`}
                snapRows={false}
                listRingClassName="rounded-none border-0"
              >
                <div className="flex flex-col gap-1">
                  {filtered.map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      formatMoney={formatMoney}
                      onSelect={onSelect}
                      t={t}
                    />
                  ))}
                </div>
              </AdminListWithScrollbarRail>
            </div>
          )}

          <button
            type="button"
            onClick={() => addToCartFromModal(filtered[0])}
            disabled={filtered.length === 0}
            className={cn(
              "mt-3 w-full rounded-xl bg-orange-300 px-4 py-2 text-sm font-dana-medium text-zinc-800 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-900",
              filtered.length === 0 && "opacity-50",
            )}
          >
            {t("admin.posProductModal.addFirst")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** ردیف محصول — مشابه ردیف فاکتور حسابداری */
function ProductRow({
  product,
  formatMoney,
  onSelect,
  t,
}: {
  product: PosSearchProduct;
  formatMoney: (v: number) => string;
  onSelect: (p: PosSearchProduct, variationId?: number) => void;
  t: (k: string, p?: Record<string, string | number>) => string;
}) {
  if (product.variations.length <= 1) {
    const v = product.variations[0];
    return (
      <ProductCard
        product={product}
        variation={v}
        formatMoney={formatMoney}
        t={t}
        onSelect={() => onSelect(product, v?.id)}
      />
    );
  }
  // چند تنوع — لیست بازتنید
  return <ProductMultiVariation {...{ product, formatMoney, onSelect, t }} />;
}

/** کارت محصول تک‌تنوعی — شامبیهٔ ردیف فاکتور */
function ProductCard({
  product,
  variation,
  formatMoney,
  t,
  onSelect,
}: {
  product: PosSearchProduct;
  variation?: PosProductVariation;
  formatMoney: (v: number) => string;
  t: (k: string, p?: Record<string, string | number>) => string;
  onSelect: () => void;
}) {
  const stock = variation?.quantity ?? 0;
  return (
    <div className="grid grid-cols-[60px_1fr_auto] items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 dark:border-white/10 dark:bg-zinc-800/60">
      {/* تصویر + نام */}
      <div className="flex flex-col items-center justify-center gap-1">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-50 dark:bg-zinc-700">
          {product.main_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.main_image} alt={product.name} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <span className="block truncate text-xs text-gray-400">{product.category_name}</span>
      </div>

      <div className="min-w-0">
        <div className="font-dana-medium text-sm text-zinc-700 dark:text-white">{product.name}</div>
        <div className="mt-1 truncate text-xs text-gray-400">
          {t("admin.posProductModal.barcode")}: {product.barcode ?? "—"}
        </div>
        {/* سطرهای آماری مانند نرم‌افزارهای حسابداری */}
        {variation ? (
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
            <Stat label={t("admin.posProductModal.price")} value={formatMoney(variation.price)} tone="info" />
            <Stat label={t("admin.posProductModal.lastSold")} value={fmtStat(variation.last_sold_price, formatMoney)} tone="muted" />
            <Stat label={t("admin.posProductModal.maxPrice")} value={fmtStat(variation.max_sale_price, formatMoney)} tone="muted" />
            <Stat label={t("admin.posProductModal.stock")} value={String(stock)} tone={stock > 0 ? "success" : "danger"} />
            {product.is_credit_sale && variation.credit_price != null && (
              <Stat label={t("admin.posProductModal.creditPrice")} value={formatMoney(variation.credit_price)} tone="info" />
            )}
          </div>
        ) : (
          <span className="text-xs text-gray-400">{t("admin.posProductModal.noVariation")}</span>
        )}
      </div>

      <button
        type="button"
        onClick={onSelect}
        disabled={stock <= 0}
        className={cn(
          "shrink-0 rounded-xl px-4 py-2 text-xs font-dana-medium transition",
          stock > 0
            ? "bg-orange-300 text-zinc-800 hover:bg-orange-400 dark:text-zinc-900"
            : "cursor-not-allowed bg-gray-200 text-gray-500 dark:bg-zinc-700 dark:text-zinc-400",
        )}
      >
        {t("admin.posProductModal.add")}
      </button>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "info" | "success" | "danger" | "muted";
}) {
  const toneCls =
    tone === "info"
      ? "text-brand"
      : tone === "success"
        ? "text-green-600 dark:text-green-400"
        : tone === "danger"
          ? "text-red-500"
          : "text-gray-400";
  return (
    <div className={cn("rounded-md bg-gray-50 px-1.5 py-1 dark:bg-zinc-800")}>
      <div className="text-[10px] text-gray-500 dark:text-gray-400">{label}:</div>
      <div className={cn("font-dana-demibold", toneCls)}>{value}</div>
    </div>
  );
}

function fmtStat(
  v: number | null | undefined,
  fmt: (n: number) => string,
) {
  if (v == null) return "—";
  return fmt(v);
}

/**
 * محصولات چندتنوع — کارت سرصفحه + منوی آبشاری تنوع‌ها
 * (اگر تنوعات بیش از یک باشند، کاربر روی کارت کلیک می‌کند تا تنوع موردنظر را انتخاب کند)
 */
function ProductMultiVariation({
  product,
  formatMoney,
  onSelect,
  t,
}: {
  product: PosSearchProduct;
  formatMoney: (v: number) => string;
  onSelect: (p: PosSearchProduct, variationId?: number) => void;
  t: (k: string, p?: Record<string, string | number>) => string;
}) {
  const [open, setOpen] = useState(false);
  const def = product.variations[0];
  return (
    <div className="rounded-xl border border-gray-100 bg-white dark:border-white/10 dark:bg-zinc-800/60">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 p-3 text-right transition hover:bg-gray-50 dark:hover:bg-zinc-800/50"
      >
        <span className="font-dana-medium text-sm text-zinc-700 dark:text-white">{product.name}</span>
        <span className="text-xs text-gray-400">({product.variations.length} تنوع) • {formatMoney(def?.final_price ?? def?.price ?? 0)}</span>
        <svg
          className={cn("mr-auto h-4 w-4 text-gray-400 transition-transform", open && "rotate-180")}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="flex flex-col gap-1.5 p-3">
          {product.variations.map((v) => (
            <ProductCard
              key={v.id}
              product={product}
              variation={v}
              formatMoney={formatMoney}
              t={t}
              onSelect={() => {
                setOpen(false);
                onSelect(product, v.id);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
