"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { toast } from "react-toastify";
import { AdminListExportActions } from "@/components/molecules/admin/AdminListExportActions";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminFlashSaleCreatePanel } from "@/components/organisms/admin/AdminFlashSaleCreatePanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { useAdminProducts } from "@/hooks/queries/use-admin-products";
import { useUpdateFlashSale } from "@/hooks/queries/use-admin-flash-sales";
import { queryKeys } from "@/lib/query/keys";
import { filterAdminProducts } from "@/lib/admin-product-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";
import {
  downloadAdminTableListExcel,
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-export";
import type { MockFlashSale } from "@/data/mock-panel-data";
import type { AdminProductRow } from "@/types/admin-product";
import {
  computeFlashSalePrice,
  hasFlashSaleForProduct,
  resolveFlashSaleForProduct,
} from "@/lib/admin-flash-sale-display";
import {
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import { formatAmountDigits, formatIntegerDigits } from "@/lib/i18n/format";

const FLASH_SALE_TABLE_CLASS =
  "min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem]";

type FlashSaleListFilter = "all" | "registered";

const FLASH_SALE_LIST_FILTERS: FlashSaleListFilter[] = ["all", "registered"];

/**
 * استپر تعداد فروش ویژه در ویو موبایل — هر لمس بلافاصله نمایش داده می‌شود و
 * ثبت نهایی با تاخیر کوتاه انجام می‌شود تا لمس‌های پشت‌سرهم فقط یک درخواست
 * بفرستند (رفتار کند قبلی: یک درخواست شبکه به‌ازای هر لمس).
 */
function SaleQuantityStepper({
  saleQuantity,
  stock,
  disabled,
  onCommit,
}: {
  saleQuantity: number;
  stock: number;
  disabled: boolean;
  /**
   * ثبت مقدار نهایی — done پس از موفقیت یا خطا صدا زده می‌شود تا حالت انتظار
   * پاک شود؛ fail پیام خطای سرور را زیر همان کنترل نشان می‌دهد (نه توست).
   */
  onCommit: (qty: number, done: () => void, fail: (message: string) => void) => void;
}) {
  const { locale } = useLocale();
  const [pendingQty, setPendingQty] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const pendingRef = useRef<number | null>(null);
  const displayQty = pendingQty ?? saleQuantity;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // سرور مقدار کامیت‌شده را تأیید کرد — حالت انتظار بدون پرش نمایشی پاک می‌شود
  if (pendingQty !== null && saleQuantity === pendingQty) {
    setPendingQty(null);
  }

  function step(delta: number) {
    setError(null);
    const next = Math.min(stock, Math.max(1, displayQty + delta));
    if (next === displayQty) return;
    pendingRef.current = next;
    setPendingQty(next);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const target = pendingRef.current;
      pendingRef.current = null;
      if (target === null) {
        setPendingQty(null);
        return;
      }
      onCommit(target, () => setPendingQty(null), setError);
    }, 700);
  }

  const stepButtonClass =
    "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-sm leading-none text-zinc-600 transition active:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300";

  return (
    <div className="flex min-w-0 flex-col items-center">
      {/* در موبایل ارتفاع محتوا هم‌تراز دکمه‌های ستون عملیات سایر فرم‌ها نگه داشته می‌شود
          (استپر ۲۴px است و بقیه فرم‌ها ۳۲px) تا ارتفاع ردیف‌ها یکسان بماند */}
      <div className="flex items-center justify-center gap-1 max-lg:min-h-8">
        <button
          type="button"
          aria-label="+"
          disabled={disabled || displayQty >= stock}
          onClick={() => step(1)}
          className={stepButtonClass}
        >
          +
        </button>
        <span className="min-w-6 text-center text-sm font-dana-demibold tabular-nums text-zinc-700 dark:text-white">
          {formatIntegerDigits(displayQty, locale)}
        </span>
        <button
          type="button"
          aria-label="−"
          disabled={disabled || displayQty <= 1}
          onClick={() => step(-1)}
          className={stepButtonClass}
        >
          −
        </button>
      </div>
      {error ? (
        <span
          role="alert"
          title={error}
          className="mt-0.5 block w-full max-w-full truncate text-center text-[10px] font-dana leading-tight text-red-500 dark:text-red-400"
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function AdminFlashSalesPanel() {
  const { t, locale, formatDateTime } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const [searchQuery, setSearchQuery] = useState("");
  const [listFilter, setListFilter] = useState<FlashSaleListFilter>("all");
  const [formState, setFormState] = useState<{
    product: AdminProductRow;
    existingSale?: MockFlashSale;
  } | null>(null);
  /** تغییر سریع تعداد فروش ویژه از خود لیست — استپر +/- ستون تعداد در موبایل */
  const updateSale = useUpdateFlashSale();

  const { data: products = [], isLoading, isError, refetch } =
    useAdminProducts();
  const { data: flashSales = [] } = useAdminCatalog<MockFlashSale>(
    queryKeys.admin.flashSales(),
    "/backend/admin/flash-sales"
  );

  const filteredProducts = useMemo(() => {
    const byRegistration =
      listFilter === "registered"
        ? products.filter((p) => hasFlashSaleForProduct(flashSales, p.name))
        : products;
    return filterAdminProducts(byRegistration, searchQuery);
  }, [products, flashSales, searchQuery, listFilter]);

  function listFilterLabel(filter: FlashSaleListFilter): string {
    if (filter === "all") return t("admin.usersFilterAll");
    return t("admin.flashSale.registered");
  }

  const openFormForProduct = useCallback((product: AdminProductRow) => {
    const existingSale = resolveFlashSaleForProduct(flashSales, product.name);
    setFormState({ product, existingSale });
  }, [flashSales]);

  const exportColumns = useMemo((): AdminTableListColumn<AdminProductRow>[] => {
    const columns: AdminTableListColumn<AdminProductRow>[] = [
      { header: t("admin.name"), value: (r) => r.name },
      {
        header: t("admin.stock"),
        align: "center",
        value: (r) => formatIntegerDigits(r.stock, locale),
      },
      {
        header: t("admin.flashSale.price"),
        align: "center",
        value: (r) => {
          const sale = resolveFlashSaleForProduct(flashSales, r.name);
          if (!sale) return "—";
          return formatMoney(
            computeFlashSalePrice(
              r.price,
              sale.discount_type === "fixed"
                ? (sale.discount_amount ?? 0)
                : sale.discount_percent,
              sale.discount_type ?? "percent"
            )
          );
        },
      },
      {
        header: t("admin.flashSale.saleQuantity"),
        align: "center",
        value: (r) => {
          const sale = resolveFlashSaleForProduct(flashSales, r.name);
          return sale ? formatIntegerDigits(sale.sale_quantity, locale) : "—";
        },
      },
    ];

    if (listFilter === "registered") {
      columns.push({
        header: t("admin.flashSale.soldQuantity"),
        align: "center",
        value: (r) => {
          const sale = resolveFlashSaleForProduct(flashSales, r.name);
          return sale ? formatIntegerDigits(sale.sold_quantity ?? 0, locale) : "—";
        },
      });
    }

    return columns;
  }, [t, flashSales, formatMoney, listFilter, locale]);

  const exportLabels = useMemo(() => {
    const metaLine = t("admin.printFlashSalesAt", {
      date: formatDateTime(new Date()),
    });
    return {
      title: t("admin.printFlashSalesTitle"),
      metaLine,
      empty: t("common.noData"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    };
  }, [t, formatDateTime]);

  const exportDisabled = filteredProducts.length === 0;

  async function handleExportPdf() {
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      await downloadAdminTableListPdf(
        filteredProducts,
        exportColumns,
        exportLabels,
        locale,
        `flash-sales-${stamp}.pdf`
      );
    } catch (err) {
      console.error(err);
      toast.error(t("admin.exportProductsPdfError"));
    }
  }

  function handleExportExcel() {
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      downloadAdminTableListExcel(
        filteredProducts,
        exportColumns,
        exportLabels,
        `flash-sales-${stamp}.xlsx`
      );
    } catch (err) {
      console.error(err);
      toast.error(t("common.error"));
    }
  }

  function handlePrintList() {
    try {
      openAdminTableListPrintPreview(
        filteredProducts,
        exportColumns,
        exportLabels,
        locale
      );
    } catch (err) {
      console.error(err);
      toast.error(t("common.error"));
    }
  }

  const columns = useMemo(() => {
    const priceHeaderMobile = (
      <span className="flex flex-col items-center gap-0.5 leading-tight lg:hidden">
        <span className="whitespace-nowrap">{t("admin.flashSale.priceColumn")}</span>
        <span className="text-[10px] font-dana font-normal text-gray-500 dark:text-gray-400">
          ({unitLabel})
        </span>
      </span>
    );

    return [
      {
        key: "name",
        header: t("admin.name"),
        align: "start" as const,
        className:
          "max-lg:w-[36%] max-lg:min-w-0 max-lg:px-2 lg:max-w-[20rem] lg:min-w-0 lg:overflow-hidden lg:px-5",
        render: (row: AdminProductRow) => (
          <button
            type="button"
            title={row.name}
            onClick={() => openFormForProduct(row)}
            className="w-full min-w-0 cursor-pointer text-start font-dana text-orange-300 hover:underline max-lg:block max-lg:max-w-full max-lg:truncate max-lg:text-xs lg:block lg:max-w-full lg:truncate lg:whitespace-nowrap"
          >
            {row.name}
          </button>
        ),
      },
      {
        key: "stock",
        header: t("admin.stock"),
        align: "center" as const,
        // ستون موجودی در ویو موبایل نمایش داده نمی‌شود (جای آن ستون تعداد است)
        className: "max-lg:hidden",
        render: (row: AdminProductRow) => formatIntegerDigits(row.stock, locale),
      },
      {
        key: "flash_sale_price",
        header: (
          <>
            {priceHeaderMobile}
            <span className="hidden lg:inline">
              {t("admin.flashSale.priceColumn")} ({unitLabel})
            </span>
          </>
        ),
        align: "center" as const,
        // مبلغ در موبایل نباید بشکند؛ شکستن، ردیف را دوخطی و بلندتر از بقیه فرم‌ها می‌کرد
        className:
          "max-lg:w-[24%] max-lg:min-w-0 max-lg:whitespace-nowrap max-lg:px-1 max-lg:text-xs lg:w-0 lg:whitespace-nowrap lg:px-4",
        render: (row: AdminProductRow) => {
          const sale = resolveFlashSaleForProduct(flashSales, row.name);
          if (!sale) {
            return <span className="flex min-h-8 items-center justify-center text-sm font-dana text-gray-400">—</span>;
          }
          const amount = computeFlashSalePrice(
            row.price,
            sale.discount_type === "fixed"
              ? (sale.discount_amount ?? 0)
              : sale.discount_percent,
            sale.discount_type ?? "percent"
          );
          return (
            <>
              <span className="inline-block lg:hidden" dir="ltr">
                {formatAmountDigits(amount, locale)}
              </span>
              <span className="hidden lg:inline">
                {formatAmountDigits(amount, locale)}
              </span>
            </>
          );
        },
      },
      {
        key: "sale_quantity",
        header: (
          <>
            <span className="lg:hidden">{t("admin.flashSale.saleQuantityShort")}</span>
            <span className="hidden lg:inline">{t("admin.flashSale.saleQuantity")}</span>
          </>
        ),
        align: "center" as const,
        className: "max-lg:w-[28%] max-lg:min-w-0 max-lg:px-1 lg:w-0 lg:whitespace-nowrap lg:px-4",
        render: (row: AdminProductRow) => {
          const sale = resolveFlashSaleForProduct(flashSales, row.name);
          if (!sale) {
            return <span className="flex min-h-8 items-center justify-center text-sm font-dana text-gray-400">—</span>;
          }
          const busy = updateSale.isPending && updateSale.variables?.id === sale.id;
          return (
            <>
              {/* موبایل: استپر با ثبت بهینه — هر لمس فوری نمایش داده می‌شود و ثبت نهایی با تاخیر کوتاه */}
              <div className="lg:hidden" onClick={(e) => e.stopPropagation()}>
                <SaleQuantityStepper
                  saleQuantity={sale.sale_quantity}
                  stock={row.stock}
                  disabled={busy}
                  onCommit={(qty, done, fail) => {
                    updateSale.mutate(
                      {
                        id: sale.id,
                        sale_quantity: qty,
                        discount_type: sale.discount_type,
                        discount_percent: sale.discount_percent,
                        discount_amount: sale.discount_amount,
                        starts_at: sale.starts_at,
                        ends_at: sale.ends_at,
                        is_active: sale.is_active,
                      },
                      {
                        // onSuccess عمداً done را صدا نمی‌زند: مقدار بهینه تا
                        // رسیدن refetch (تأیید سرور) نمایش داده می‌شود و پرش
                        // عدد به مقدار قبلی رخ نمی‌دهد؛ پاک‌شدن در رندر وقتی
                        // saleQuantity به مقدار کامیت‌شده رسید انجام می‌شود.
                        onError: (e) => {
                          fail(e instanceof Error ? e.message : t("common.error"));
                          done();
                        },
                      }
                    );
                  }}
                />
              </div>
              <span className="hidden lg:inline">
                {formatIntegerDigits(sale.sale_quantity, locale)}
              </span>
            </>
          );
        },
      },
      {
        key: "actions",
        header: t("common.actions"),
        align: "center" as const,
        className: "max-lg:w-0 max-lg:max-w-0 max-lg:min-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px] lg:w-[7rem] lg:min-w-[7rem] lg:max-w-[7rem] lg:overflow-hidden lg:whitespace-nowrap",
        render: (row: AdminProductRow) => {
          const hasSale = hasFlashSaleForProduct(flashSales, row.name);
          const actionTitle = hasSale
            ? t("admin.flashSale.edit")
            : t("admin.flashSale.register");
          return (
            <div
              // در موبایل ستون عملیات مخفی است؛ اگر رندر بماند ارتفاع دکمه‌اش به ردیف اضافه می‌شود
              className={`${adminTableActionsRowClass(false, true)} min-w-0 max-w-full max-lg:hidden lg:w-full`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                title={actionTitle}
                onClick={() => openFormForProduct(row)}
                className={`${
                  hasSale ? ADMIN_ACTION_NEUTRAL : ADMIN_ACTION_SUCCESS
                } admin-action-btn--grow relative max-lg:px-2 max-lg:py-1 max-lg:text-xs max-lg:leading-tight lg:w-full lg:min-w-0 lg:max-w-full`}
              >
                <span
                  className={`whitespace-nowrap ${
                    hasSale ? "" : "invisible"
                  }`}
                  aria-hidden={!hasSale}
                >
                  {hasSale ? t("common.edit") : t("admin.flashSale.registerShort")}
                </span>
                <span
                  className={`absolute inset-0 flex items-center justify-center whitespace-nowrap ${
                    hasSale ? "invisible" : ""
                  }`}
                  aria-hidden={hasSale}
                >
                  {t("admin.flashSale.registerShort")}
                </span>
                <span
                  className={`absolute inset-0 flex items-center justify-center whitespace-nowrap ${
                    hasSale ? "" : "invisible"
                  }`}
                  aria-hidden={!hasSale}
                >
                  {t("common.edit")}
                </span>
              </button>
            </div>
          );
        },
      },
    ];
  }, [t, locale, unitLabel, flashSales, openFormForProduct, updateSale]);

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (formState) {
    const formTitle = formState.existingSale
      ? t("admin.flashSale.editTitle")
      : t("admin.flashSale.createTitle");

    return (
      <div className={`${ADMIN_PANEL_FADE_OVERLAY_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} gap-2`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
              {formTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setFormState(null)}
            className={ADMIN_USER_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
        <AdminFlashSaleCreatePanel
          product={formState.product}
          existingSale={formState.existingSale}
          onSaved={() => setFormState(null)}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 max-lg:flex-nowrap">
        <div className="min-w-0">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.flashSales")}
          </h2>
          <p className="mt-1 hidden text-sm font-dana text-gray-500 lg:block">
            {t("admin.flashSale.selectProductHint")}
          </p>
        </div>
        <AdminListExportActions
          disabled={exportDisabled}
          onPrint={handlePrintList}
          onExportPdf={handleExportPdf}
          onExportExcel={handleExportExcel}
          printAriaLabel={t("admin.printFlashSalesList")}
        />
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.flashSale.searchPlaceholder")}
          placeholderMobile={t("admin.flashSale.searchPlaceholderShort")}
          endAction={
            <AdminBarcodeScanButton
              onScan={(code) => {
                setSearchQuery(code);
                toast.success(t("admin.barcodeScanSuccess"));
              }}
            />
          }
          trailing={
            <AdminPanelSearchStatusFilters
              filters={FLASH_SALE_LIST_FILTERS}
              value={listFilter}
              onChange={setListFilter}
              getLabel={listFilterLabel}
              ariaLabel={t("admin.flashSale.listFilter")}
            />
          }
        />
{/* اعلام برای صفحه‌خوان، بدون اشغال فضا؛ فاصله سرچ تا لیست مثل بقیه فرم‌ها بماند */}
<p aria-live="polite" className="sr-only">{t("common.updating")}</p>
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${listFilter}-${filteredProducts.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredProducts}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName={FLASH_SALE_TABLE_CLASS}
          onRowClick={(row) => openFormForProduct(row)}
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
