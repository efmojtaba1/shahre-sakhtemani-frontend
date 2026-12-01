"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "@/components/providers/LocaleProvider";
import { queryFetch } from "@/lib/query/fetcher";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { ADMIN_PRINT_ICON_BTN_CLASS } from "@/lib/admin-list-export-styles";
import { formatIntegerDigits, normalizeAmountDigits } from "@/lib/i18n/format";
import { phoneDisplayValue } from "@/lib/phone-input-display";

/** استعلام قیمت محصول — فیلدهای واقعی بک‌اند */
interface AdminInquiry {
  id: number;
  sale_type: string | null;
  product: string | null;
  spec: string | null;
  qty: number | null;
  unit: string | null;
  name: string | null;
  phone: string | null;
  status: string | null;
  admin_note: string | null;
  created_at: string | null;
}

type SaleTypeFilter = "all" | "wholesale" | "retail";

const SALE_TYPE_FILTERS: SaleTypeFilter[] = ["all", "wholesale", "retail"];

const SALE_TYPE_LABEL: Record<SaleTypeFilter, string> = {
  all: "همه",
  wholesale: "عمده",
  retail: "خرده",
};

/** بج نوع فروش — هم‌سبک با بج وضعیت */
const SALE_TYPE_BADGE: Record<string, { fa: string; cls: string }> = {
  wholesale: {
    fa: "عمده",
    cls: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  },
  retail: {
    fa: "خرده",
    cls: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  },
};

const STATUS_LABEL: Record<string, { fa: string; cls: string }> = {
  new: { fa: "جدید", cls: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" },
  contacted: { fa: "تماس گرفته شد", cls: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  done: { fa: "تکمیل شد", cls: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300" },
};

/**
 * همهٔ سلول‌ها تک‌خطی می‌مانند: جدول با `table-fixed` و عرض درصدی ستون‌ها
 * چیده می‌شود و متن‌های بلند (محصول/نام) با truncate کوتاه می‌شوند، نه شکسته.
 */
const NOWRAP = "whitespace-nowrap";

/** دکمه تماس — وسط‌چین با پس‌زمینه هاور (بدون بیرون‌زدگی از ستون) */
const CONTACT_BTN_CLASS = `${ADMIN_PRINT_ICON_BTN_CLASS} h-8 w-8 rounded-lg hover:bg-orange-300/15 hover:text-orange-400 dark:hover:bg-orange-300/15`;

async function fetchInquiries(): Promise<AdminInquiry[]> {
  const res = await queryFetch<Record<string, unknown>>("/backend/admin/shop-inquiries?per_page=500");
  const data = res?.data;
  // data مستقیماً آرایه است
  if (Array.isArray(data)) return data as AdminInquiry[];
  // صفحه‌بندی لاراول: data.data
  if (data && typeof data === "object") {
    const inner = (data as { data?: unknown }).data;
    if (Array.isArray(inner)) return inner as AdminInquiry[];
  }
  return [];
}

export default function AdminInquiriesPanel() {
  const { formatDateTime, locale } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const [saleTypeFilter, setSaleTypeFilter] = useState<SaleTypeFilter>("all");

  /**
   * جستجو سمت کلاینت انجام می‌شود؛ کلید کوئری عمداً به متن جستجو/فیلتر وابسته
   * نیست. قبلاً کلید شامل `searchQuery` بود و هر کاراکتر یک درخواست تازه می‌زد
   * که حالت `isLoading` را روشن می‌کرد و کل پنل (با نوار جستجو) از نو رندر
   * می‌شد — همان «رفرش» محسوس هنگام تایپ.
   */
  const { data: inquiries = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-inquiries"],
    queryFn: fetchInquiries,
  });

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((r) => {
      if (saleTypeFilter !== "all" && r.sale_type !== saleTypeFilter) return false;
      if (!q) return true;
      return [r.name, r.phone, r.product, r.sale_type, r.spec]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [inquiries, searchQuery, saleTypeFilter]);

  const columns = [
    {
      key: "id",
      header: "#",
      align: "center" as const,
      className: `w-[5%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminInquiry) => (
        <span className="num text-ink-muted">{r.id}</span>
      ),
    },
    {
      key: "product",
      header: "محصول",
      align: "start" as const,
      className: `w-[24%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminInquiry) => (
        <span className="block truncate text-orange-300" title={r.product ?? ""}>
          {r.product || "—"}
        </span>
      ),
    },
    {
      key: "qty",
      header: "مقدار",
      align: "center" as const,
      className: `hidden w-[9%] lg:table-cell ${NOWRAP}`,
      render: (r: AdminInquiry) =>
        r.qty ? (
          // جداکنندهٔ هزارگان از ۱۰۰۰ به بالا + فاصلهٔ ثابت تا واحد
          <span className="num inline-flex items-center gap-1.5 whitespace-nowrap">
            <span>{formatIntegerDigits(Number(r.qty), locale)}</span>
            {r.unit ? <span className="text-ink-muted">{r.unit}</span> : null}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "sale_type",
      header: "نوع فروش",
      align: "center" as const,
      className: `hidden w-[9%] lg:table-cell ${NOWRAP}`,
      render: (r: AdminInquiry) => {
        const badge = r.sale_type ? SALE_TYPE_BADGE[r.sale_type] : undefined;
        if (!badge) return "—";
        return (
          <span
            className={`inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ${badge.cls}`}
          >
            {badge.fa}
          </span>
        );
      },
    },
    {
      key: "name",
      header: "نام مشتری",
      align: "start" as const,
      className: `hidden w-[13%] md:table-cell ${NOWRAP}`,
      render: (r: AdminInquiry) => (
        <span className="block truncate" title={r.name ?? ""}>
          {r.name || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "تلفن",
      align: "center" as const,
      className: `hidden w-[14%] !px-2 lg:table-cell ${NOWRAP}`,
      render: (r: AdminInquiry) => (
        /* مثل فرم ویرایش مشتری: موبایل ۴-۳-۴ و تلفن ثابت ۳-۴-۴، در فارسی با ارقام فارسی */
        <span dir="ltr" className="num inline-block whitespace-nowrap">
          {r.phone ? phoneDisplayValue(normalizeAmountDigits(r.phone), locale) : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      align: "center" as const,
      className: `w-[11%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminInquiry) => {
        const st = STATUS_LABEL[r.status ?? "new"] ?? STATUS_LABEL.new;
        return (
          <span
            className={`inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ${st.cls}`}
          >
            {st.fa}
          </span>
        );
      },
    },
    {
      key: "created",
      header: "تاریخ",
      align: "center" as const,
      className: `hidden w-[8%] xl:table-cell ${NOWRAP}`,
      render: (r: AdminInquiry) =>
        r.created_at ? (
          <span className="num text-xs text-ink-muted">
            {formatDateTime ? formatDateTime(r.created_at) : r.created_at}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "actions",
      header: "عملیات",
      align: "center" as const,
      /* padding کم تا دکمه دقیقاً وسط ستون بنشیند و از آن بیرون نزند */
      className: `w-[7%] !px-1 max-lg:!px-1 ${NOWRAP}`,
      render: (r: AdminInquiry) => (
        <div className="flex items-center justify-center">
          <a
            /* tel: همیشه ارقام لاتین — حتی وقتی نمایش فارسی است */
            href={`tel:${normalizeAmountDigits(r.phone ?? "")}`}
            className={CONTACT_BTN_CLASS}
            title="تماس با مشتری"
            aria-label="تماس با مشتری"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z" />
            </svg>
          </a>
        </div>
      ),
    },
  ];

  return (
    <PanelLoadState
      fill
      isLoading={isLoading}
      isError={isError}
      hasData={inquiries.length > 0}
      onRetry={() => refetch()}
      errorMessageKey="common.error"
    >
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {"استعلام‌ها"}
          </h2>
        </div>
        {/* همان نوار جستجوی تمام‌عرض فرم محصولات + چیپ‌های فیلتر نوع فروش */}
        <div className="shrink-0">
          <AdminPanelSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="جستجوی نام / محصول / تلفن..."
            trailing={
              <AdminPanelSearchStatusFilters
                filters={SALE_TYPE_FILTERS}
                value={saleTypeFilter}
                onChange={setSaleTypeFilter}
                getLabel={(f) => SALE_TYPE_LABEL[f]}
                ariaLabel="فیلتر نوع فروش"
              />
            }
          />
        </div>
        <AdminListWithScrollbarRail
          snapOnMobile
          scrollableX
          contentKey={`inquiries-${filtered.length}`}
        >
          <DataTable
            columns={columns}
            data={filtered}
            emptyMessage="استعلامی ثبت نشده است"
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            tableClassName="min-w-0 w-full table-fixed lg:min-w-[48rem]"
          />
        </AdminListWithScrollbarRail>
      </div>
    </PanelLoadState>
  );
}
