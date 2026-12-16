"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUpdateAdminInquiry } from "@/hooks/queries/use-admin-shop-features";
import { useLocale } from "@/components/providers/LocaleProvider";
import { queryFetch } from "@/lib/query/fetcher";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { ADMIN_ACTION_NEUTRAL } from "@/lib/admin-action-button-styles";
import { formatIntegerDigits, normalizeAmountDigits } from "@/lib/i18n/format";
import { phoneDisplayValue } from "@/lib/phone-input-display";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { AdminPosProductInfoModal } from "@/components/organisms/admin/AdminPosProductInfoModal";
import { fetchPosProduct, fetchPosProducts } from "@/hooks/queries/use-pos";
import { appToast } from "@/lib/toast";
import type { PosSearchProduct } from "@/types/pos";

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
  /** محصول/تنوع انتخاب‌شده از کاتالوگ در فرم استعلام (اگر کالا در سایت بوده) */
  product_id: number | null;
  variation_id: number | null;
  created_at: string | null;
}

type SaleTypeFilter = "all" | "wholesale" | "retail";

const SALE_TYPE_FILTERS: SaleTypeFilter[] = ["all", "wholesale", "retail"];

const SALE_TYPE_LABEL: Record<SaleTypeFilter, string> = {
  all: "همه",
  wholesale: "عمده",
  retail: "خرده",
};

type StatusFilter = "all" | "new" | "contacted" | "done";

const STATUS_FILTERS: StatusFilter[] = ["all", "new", "contacted", "done"];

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

/**
 * یکسان‌سازی نام محصول برای تطبیق دقیق: ی/ك عربی، نیم فاصله، ارقام فارسی و علائم.
 * نام محصول استعلام متن آزاد است؛ بدون این کار «سیمان تیپ ۲» با «سیمان تیپ 2» یکی دیده نمی شد.
 */
function normalizeProductName(value: string): string {
  return value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200e\u200f]/g, " ")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[()\[\]{}،,؛;:.!?؟«»"'\-_/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** ردیف عملیات: یک دکمه = تمام عرض ستون، چند دکمه = تقسیم مساوی (مثل فرم ویژگی‌ها) */
const ACTIONS_ROW_CLASS = "flex w-full min-w-0 flex-wrap items-center justify-center gap-2 max-lg:gap-1 lg:flex-nowrap";
/** اندازهٔ استاندارد دکمه‌های عملیات: دسکتاپ پیش‌فرض، موبایل فشرده (مثل فرم ویژگی‌ها) */
const ACTION_BTN_CLASS = "admin-action-btn--grow min-w-0 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight";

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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const update = useUpdateAdminInquiry();
  const [editing, setEditing] = useState<AdminInquiry | null>(null);
  const [editStatus, setEditStatus] = useState("new");
  const [editNote, setEditNote] = useState("");
  const [editError, setEditError] = useState("");
  /** مودال اطلاعات محصول (همان مودال صندوق فروش) — با کلیک روی نام محصول */
  const [infoProduct, setInfoProduct] = useState<PosSearchProduct | null>(null);
  /** تنوع انتخاب‌شده در استعلام — در مودال اطلاعات محصول هایلایت می‌شود */
  const [infoVariationId, setInfoVariationId] = useState<number | null>(null);
  const [infoLoading, setInfoLoading] = useState(false);
  /** چند محصول هم نام پیدا شد؟ کاربر خودش محصول درست را انتخاب می‌کند */
  const [infoCandidates, setInfoCandidates] = useState<{
    query: string;
    items: PosSearchProduct[];
  } | null>(null);
  const [infoPickerLoading, setInfoPickerLoading] = useState(false);

  function startEdit(row: AdminInquiry) {
    setEditing(row);
    setEditStatus(row.status ?? "new");
    setEditNote(row.admin_note ?? "");
    setEditError("");
  }

  /**
   * نام محصول استعلام متن آزاد است (نه شناسه) و جستجوی صندوق فروش فقط
   * زیررشتهٔ کامل را می بیند؛ چند شکل از همان نام به ترتیب امتحان می شود
   * (ارقام فارسی، متن یکسان شده، دو کلمهٔ اول، کلمهٔ اول) تا نام های ناقص
   * یا با ارقام متفاوت هم پیدا شوند.
   */
  async function searchInquiryProduct(name: string): Promise<PosSearchProduct[]> {
    const normalized = normalizeProductName(name);
    const faDigits = normalized.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
    const tokens = faDigits.split(" ").filter((token) => token.length > 1);
    const attempts = [
      faDigits,
      normalized,
      tokens.slice(0, 2).join(" "),
      tokens[0] ?? "",
    ].filter((q, index, arr) => q.length > 1 && arr.indexOf(q) === index);

    for (const q of attempts) {
      const results = await fetchPosProducts(q.slice(0, 64));
      if (results.length > 0) return results;
    }
    return [];
  }

  /**
   * استعلام جدید شناسه محصول و تنوع را همراه دارد → همان محصول دقیق باز می شود.
   * رکوردهای قدیمی فقط نام دارند؛ برای آن ها با نام جستجو می شود و اگر یک محصول
   * مشخص بود مودال باز می شود، وگرنه لیست انتخاب تا اطلاعات اشتباه نمایش داده نشود.
   */
  async function openProductInfo(row: AdminInquiry) {
    if (infoLoading) return;

    if (row.product_id) {
      setInfoLoading(true);
      try {
        const product = await fetchPosProduct(row.product_id);
        if (!product) {
          appToast.error("محصول موردنظر پیدا نشد");
          return;
        }
        setInfoVariationId(row.variation_id ?? null);
        setInfoProduct(product);
      } catch (err) {
        appToast.error(err instanceof Error ? err.message : "خطا در دریافت اطلاعات محصول");
      } finally {
        setInfoLoading(false);
      }
      return;
    }

    const q = (row.product ?? "").trim();
    if (!q) return;
    setInfoLoading(true);
    try {
      const results = await searchInquiryProduct(q);
      if (results.length === 0) {
        appToast.error("محصولی با این نام پیدا نشد");
        return;
      }
      const normalizedQuery = normalizeProductName(q);
      const exact = results.filter((p) => normalizeProductName(p.name) === normalizedQuery);
      if (exact.length === 1) {
        setInfoVariationId(null);
        setInfoProduct(exact[0]);
        return;
      }
      if (results.length === 1) {
        setInfoVariationId(null);
        setInfoProduct(results[0]);
        return;
      }
      setInfoCandidates({ query: q, items: results });
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "خطا در دریافت اطلاعات محصول");
    } finally {
      setInfoLoading(false);
    }
  }

  /** جستجوی دستی داخل لیست انتخاب (وقتی نام استعلام با نام محصول یکی نیست) */
  async function searchProductCandidates(query: string) {
    const q = query.trim();
    if (!q || infoPickerLoading) return;
    setInfoPickerLoading(true);
    try {
      const results = await fetchPosProducts(q.slice(0, 64));
      setInfoCandidates({ query, items: results });
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : "خطا در دریافت اطلاعات محصول");
    } finally {
      setInfoPickerLoading(false);
    }
  }

  async function saveEdit() {
    if (!editing) return;
    setEditError("");
    try {
      await update.mutateAsync({
        id: editing.id,
        status: editStatus,
        admin_note: editNote.trim() || undefined,
      });
      setEditing(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "خطا در ذخیره");
    }
  }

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
      if (statusFilter !== "all" && (r.status ?? "new") !== statusFilter) return false;
      if (!q) return true;
      return [r.name, r.phone, r.product, r.sale_type, r.spec]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [inquiries, searchQuery, saleTypeFilter, statusFilter]);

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
      render: (r: AdminInquiry) =>
        r.product ? (
          // همان مودال اطلاعات محصول صندوق فروش
          <button
            type="button"
            disabled={infoLoading}
            onClick={(e) => {
              e.stopPropagation();
              void openProductInfo(r);
            }}
            title={r.product}
            className={`block max-w-full cursor-pointer truncate text-start text-orange-300 hover:underline ${
              infoLoading ? "animate-pulse" : ""
            }`}
          >
            {r.product}
          </button>
        ) : (
          "—"
        ),
    },
    {
      key: "qty",
      header: "مقدار",
      align: "center" as const,
      className: `hidden w-[9%] lg:table-cell ${NOWRAP}`,
      render: (r: AdminInquiry) =>
        r.qty ? (
          // عدد سمت راست و واحد سمت چپ آن (جهت RTL روی ردیف، ارقام فقط روی عدد)
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="num">{formatIntegerDigits(Number(r.qty), locale)}</span>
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
          <div className="flex w-full items-center justify-center">
            <span
              className={`inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ${st.cls}`}
            >
              {st.fa}
            </span>
          </div>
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
      /* عرض ستون ثابت: دکمه‌ها با grow بین خودشان تقسیم می‌کنند و لبهٔ آخر
         با پدینگ ۲۰px از بوردر جدول می‌ماند */
      className: `min-w-0 max-lg:w-[5.5rem] max-lg:px-0.5 lg:w-[11rem] lg:min-w-[11rem] lg:max-w-[11rem] ${NOWRAP}`,
      render: (r: AdminInquiry) => (
        <div className={ACTIONS_ROW_CLASS}>
          <button
            type="button"
            onClick={() => startEdit(r)}
            className={`${ADMIN_ACTION_NEUTRAL} ${ACTION_BTN_CLASS}`}
          >
            ویرایش
          </button>
          <a
            /* tel: همیشه ارقام لاتین — حتی وقتی نمایش فارسی است */
            href={`tel:${normalizeAmountDigits(r.phone ?? "")}`}
            className={`${ADMIN_ACTION_NEUTRAL} ${ACTION_BTN_CLASS}`}
          >
            تماس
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
            placeholder="جستجوی محصول ، مشتری ، تلفن ..."
            trailing={
              <>
                <AdminPanelSearchStatusFilters
                  filters={SALE_TYPE_FILTERS}
                  value={saleTypeFilter}
                  onChange={setSaleTypeFilter}
                  getLabel={(f) => SALE_TYPE_LABEL[f]}
                  ariaLabel="فیلتر نوع فروش"
                />
                {/* فیلتر وضعیت به‌صورت منوی پایین‌افتادنی، مثل فرم سفارشات */}
                <AdminPanelSearchStatusFilters
                  filters={STATUS_FILTERS}
                  value={statusFilter}
                  onChange={setStatusFilter}
                  getLabel={(f) =>
                    f === "all" ? "همه وضعیت ها" : (STATUS_LABEL[f]?.fa ?? f)
                  }
                  ariaLabel="فیلتر وضعیت استعلام"
                  variant="dropdown"
                />
              </>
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

        {editing ? (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="ویرایش استعلام"
            onClick={() => setEditing(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="mb-4 font-dana-demibold text-base text-zinc-800 dark:text-white">
                استعلام #{editing.id} — {editing.name || "بدون نام"}
              </h2>
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">وضعیت</span>
                  <SelectMenu
                    value={editStatus}
                    onChange={setEditStatus}
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                    options={[
                      { value: "new", label: "جدید" },
                      { value: "contacted", label: "تماس گرفته شد" },
                      { value: "done", label: "تکمیل شد" },
                    ]}
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">
                    یادداشت ادمین (اختیاری)
                  </span>
                  <textarea
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  />
                </label>
                {editError ? <p className="text-sm font-dana text-red-500">{editError}</p> : null}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-dana text-zinc-600 transition-colors hover:bg-gray-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveEdit()}
                    disabled={update.isPending}
                    className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-dana-demibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {update.isPending ? "در حال ذخیره…" : "ذخیره"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {infoProduct ? (
          <AdminPosProductInfoModal
            product={infoProduct}
            highlightVariationId={infoVariationId ?? undefined}
            onClose={() => {
              setInfoProduct(null);
              setInfoVariationId(null);
            }}
          />
        ) : null}

        {/* چند محصول با نام مشابه — انتخاب دقیق همان محصولی که روی آن کلیک شده */}
        {infoCandidates ? (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="انتخاب محصول"
            onClick={() => setInfoCandidates(null)}
          >
            <div
              className="flex max-h-[70vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-zinc-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 p-4 dark:border-white/10">
                <h2 className="min-w-0 truncate font-dana-demibold text-base text-zinc-800 dark:text-white">
                  انتخاب محصول برای «{infoCandidates.query}»
                </h2>
                <button
                  type="button"
                  onClick={() => setInfoCandidates(null)}
                  aria-label="بستن"
                  className="shrink-0 rounded-lg px-2 py-1 text-gray-400 transition hover:text-zinc-700 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void searchProductCandidates(infoCandidates.query);
                }}
                className="flex shrink-0 items-center gap-2 border-b border-gray-100 p-3 dark:border-white/10"
              >
                <input
                  value={infoCandidates.query}
                  onChange={(e) =>
                    setInfoCandidates((prev) =>
                      prev ? { ...prev, query: e.target.value } : prev
                    )
                  }
                  placeholder="نام محصول را جستجو کنید"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none transition-all placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={infoPickerLoading}
                  className="h-10 shrink-0 rounded-xl border border-gray-200 px-3 text-xs text-zinc-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5"
                >
                  {infoPickerLoading ? "..." : "جستجو"}
                </button>
              </form>
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {infoCandidates.items.length === 0 ? (
                  <p className="p-4 text-center text-sm text-gray-500">
                    محصولی با این نام پیدا نشد
                  </p>
                ) : null}
                {infoCandidates.items.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setInfoCandidates(null);
                      setInfoVariationId(null);
                      setInfoProduct(p);
                    }}
                    className="flex w-full flex-col gap-0.5 rounded-xl p-2.5 text-start transition hover:bg-gray-50 dark:hover:bg-white/5"
                  >
                    <span className="block w-full truncate text-sm font-dana text-zinc-700 dark:text-white">
                      {p.name}
                    </span>
                    <span className="block w-full truncate text-[11px] text-gray-500 dark:text-gray-400">
                      {[p.category_name, p.unit_label, p.supplier_name]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </PanelLoadState>
  );
}
