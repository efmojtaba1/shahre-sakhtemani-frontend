"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPosProductInfoModal } from "@/components/organisms/admin/AdminPosProductInfoModal";
import { Icon } from "@/components/atoms/Icon";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_ACTION_NEUTRAL } from "@/lib/admin-action-button-styles";
import {
  fetchPosProduct,
  fetchPosProducts,
} from "@/hooks/queries/use-pos";
import type { PosSearchProduct } from "@/types/pos";
import {
  useAdminMarketPrices,
  type AdminMarketPriceRow,
} from "@/hooks/queries/use-admin-market-prices";

/** پیشوند واحد ذخیره‌شده در بک‌اند («تومان/کیلوگرم») — در جدول حذف می‌شود */
const UNIT_PREFIX = "تومان/";

/** ستون واحد فقط واحد کالا را نشان می‌دهد، نه واحد پول (تومان) را */
function unitOnly(unit?: string | null): string | null {
  if (!unit) return null;
  const trimmed = unit.trim();
  if (!trimmed) return null;
  return trimmed.startsWith(UNIT_PREFIX)
    ? trimmed.slice(UNIT_PREFIX.length).trim() || null
    : trimmed;
}

/**
 * قیمت روز بازار — فهرست قیمت‌های ثبت‌شده.
 *
 * ثبت قیمت در صفحهٔ جدا انجام می‌شود (`/admin/market-prices/new`) تا همان زبان
 * بصری فرم ایجاد محصول را داشته باشد؛ دکمهٔ «ثبت قیمت امروز» فقط یک لینک است.
 *
 * واحد پول کنار هیچ مبلغی تکرار نمی‌شود؛ فقط در هدر ستون «قیمت ما» داخل پرانتز
 * نوشته می‌شود.
 */
export function AdminMarketPricesPanel() {
  const router = useRouter();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const { data: rows = [] } = useAdminMarketPrices();
  const [searchQuery, setSearchQuery] = useState("");
  // مودال اطلاعات محصول — همان مودال فروش حضوری با کلیک روی نام محصول
  const [infoProduct, setInfoProduct] = useState<PosSearchProduct | null>(null);
  const [infoLoadingId, setInfoLoadingId] = useState<number | null>(null);

  /**
   * ردیف‌های قیمت روز شناسهٔ محصول ندارند (بک‌اند فقط نام را ذخیره می‌کند)؛
   * با جستجوی POS محصول پیدایشده و جزئیات کامل (تصویر/تنوع‌ها/آمار فروش) واکشی می‌شود.
   */
  async function openProductInfo(row: AdminMarketPriceRow) {
    if (infoLoadingId != null) return;
    setInfoLoadingId(row.id ?? -1);
    try {
      const results = await fetchPosProducts(row.product);
      const match = results.find((p) => p.name === row.product) ?? results[0];
      if (!match) {
        toast.error("محصولی برای این کالا یافت نشد");
        return;
      }
      const detail = await fetchPosProduct(match.id);
      if (detail) {
        setInfoProduct(detail);
      } else {
        toast.error("محصولی برای این کالا یافت نشد");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "دریافت اطلاعات محصول ناموفق بود");
    } finally {
      setInfoLoadingId(null);
    }
  }

  const filtered = rows
    .filter((r) =>
      !searchQuery.trim()
        ? true
        : String(r.product ?? "")
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
    )
    .map((row, index) => ({ ...row, id: row.id ?? index }));

  const columns: DataTableColumn<AdminMarketPriceRow & { id: number }>[] = [
    {
      key: "product",
      header: "کالا",
      className: "whitespace-nowrap",
      // رنگ نام کالا همان رنگ نام محصول در فهرست محصولات است — کلیک: مودال
      // اطلاعات محصول (همان مودال سبد فروش حضوری)
      render: (r: AdminMarketPriceRow) => (
        <button
          type="button"
          onClick={() => openProductInfo(r)}
          title={r.product ?? undefined}
          className="cursor-pointer truncate text-orange-300 hover:underline"
        >
          {infoLoadingId === r.id ? "…" : (r.product ?? "—")}
        </button>
      ),
    },
    {
      key: "unit",
      header: "واحد",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => (
        <span className="text-ink-muted">{unitOnly(r.unit) ?? "—"}</span>
      ),
    },
    {
      key: "low",
      header: "پایین‌ترین",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => (
        <span className="num text-left">{r.low ? formatMoneyNoUnit(Number(r.low)) : "—"}</span>
      ),
    },
    {
      key: "avg",
      header: "میانگین",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => (
        <span className="num text-left font-bold">{r.avg ? formatMoneyNoUnit(Number(r.avg)) : "—"}</span>
      ),
    },
    {
      key: "high",
      header: "بالاترین",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => (
        <span className="num text-left">{r.high ? formatMoneyNoUnit(Number(r.high)) : "—"}</span>
      ),
    },
    {
      key: "our_price",
      // تنها ستونی که واحد پول در هدرش (داخل پرانتز) می‌آید
      header: `قیمت ما (${unitLabel})`,
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => (
        <span className="num text-left text-ink dark:text-white">
          {r.our_price ? formatMoneyNoUnit(Number(r.our_price)) : "—"}
        </span>
      ),
    },
    {
      key: "trend",
      header: "روند",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) =>
        r.trend === "up" ? (
          <span className="text-danger">▲</span>
        ) : r.trend === "down" ? (
          <span className="text-success">▼</span>
        ) : (
          <span className="text-ink-faint">—</span>
        ),
    },
    {
      key: "actions",
      header: "عملیات",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) =>
        r.id ? (
          <button
            type="button"
            onClick={() => router.push(`/admin/market-prices/${r.id}/edit`)}
            className={`${ADMIN_ACTION_NEUTRAL} whitespace-nowrap`}
          >
            ویرایش
          </button>
        ) : null,
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">قیمت روز بازار</h2>
        <Link href="/admin/market-prices/new" className={ADMIN_SECONDARY_ACTION_CLASS}>
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>ثبت قیمت امروز</span>
        </Link>
      </div>

      <AdminPanelSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="جستجوی کالا..."
        iconPosition="end"
      />

      <AdminListWithScrollbarRail snapOnMobile contentKey={`market-prices-${filtered.length}`}>
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="قیمتی یافت نشد"
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 lg:min-w-[32rem]"
        />
      </AdminListWithScrollbarRail>

      {infoProduct && (
        <AdminPosProductInfoModal
          product={infoProduct}
          onClose={() => setInfoProduct(null)}
        />
      )}
    </div>
  );
}
