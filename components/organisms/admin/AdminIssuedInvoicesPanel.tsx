"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "react-toastify";
import { useQueries } from "@tanstack/react-query";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminMd3DateRangePicker } from "@/components/molecules/admin/AdminMd3DateRangePicker";
import { Icon } from "@/components/atoms/Icon";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatTimeByLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { AdminInvoiceCustomerInfoModal, type InvoiceCustomerInfo } from "@/components/organisms/admin/AdminInvoiceCustomerInfoModal";
import { AdminOrderReceiptPrint, type OrderReceiptAction } from "@/components/organisms/admin/AdminOrderReceiptPrint";
import { AdminProformaPrint } from "@/components/organisms/admin/AdminProformaPrint";
import { PosInvoicePrint } from "@/components/organisms/admin/PosInvoicePrint";
import {
  ADMIN_ACTION_DANGER,
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
} from "@/lib/admin-action-button-styles";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { availableOrderStatusActions } from "@/lib/admin-order-status";
import type { OrderStatus } from "@/types/models";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import { findPosCustomerByPhone } from "@/hooks/queries/use-pos";
import { useAdminOrders, useUpdateAdminOrderStatus } from "@/hooks/queries/use-admin-panel";
import {
  downloadInvoicePdf,
  useCancelInvoice,
  useInvoices,
  useInvoicePrintPreview,
  useProformaAction,
  useProformas,
  type OfficialInvoiceRow,
} from "@/hooks/queries/use-admin-finance";
import type { ProformaRow } from "@/types/admin-accounting";
import type { MockAdminOrder } from "@/data/mock-panel-data";
import { AdminPurchaseInvoicesListTab } from "./AdminPurchaseInvoicesListTab";

type IssuedKind = "official" | "normal" | "proforma";
type IssuedKindFilter = "all" | IssuedKind;

/** تب بالای لیست: فاکتورهای فروش یا خرید */
type InvoiceListTab = "sales" | "purchases";

const INVOICE_LIST_TABS: { id: InvoiceListTab; labelKey: string }[] = [
  { id: "sales", labelKey: "admin.invoiceTabSales" },
  { id: "purchases", labelKey: "admin.invoiceTabPurchases" },
];

interface IssuedInvoiceRow {
  id: string;
  kind: IssuedKind;
  number: string;
  /** شماره سفارش مرتبط — کلیک روی شماره، جزئیات سفارش را باز می‌کند */
  orderNumber?: string;
  /** شناسهٔ عددی سفارش — برای ابطال سفارش عادی */
  orderId?: number;
  /** کاربر سفارش‌های عادی — برای مودال اطلاعات کاربر */
  orderUser?: MockAdminOrder["user"];
  customer: string;
  amount: number;
  status: string;
  /** ISO یا Y-m-d — مقایسه بازه با slice(0,10) */
  date: string;
  invoice?: OfficialInvoiceRow;
  proforma?: ProformaRow;
}

const KIND_FILTERS: IssuedKindFilter[] = ["all", "official", "normal", "proforma"];

const KIND_BADGE_CLASS: Record<IssuedKind, string> = {
  official:
    "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  normal: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  proforma:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
};

/** رنگ بج وضعیت — کلید: وضعیت خام فاکتور رسمی/پیش‌فاکتور/سفارش */
const STATUS_BADGE_CLASS: Record<string, string> = {
  // فاکتور رسمی
  issued:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  // پیش‌فاکتور
  draft: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  approved:
    "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  converted:
    "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  expired:
    "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  // سفارش
  pending:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300",
  on_hold:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  processing:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  shipped:
    "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  delivered:
    "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  completed:
    "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  // مشترک
  canceled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  refunded:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  failed: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
};

const STATUS_BADGE_FALLBACK_CLASS =
  "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300";

function statusBadgeClass(status: string): string {
  return STATUS_BADGE_CLASS[status] ?? STATUS_BADGE_FALLBACK_CLASS;
}

/** ارقام خالص یک شمارهٔ تماس پس از نرمال‌سازی ارقام فارسی/عربی */
function phoneDigits(value?: string | null): string {
  return normalizeAmountDigits(value ?? "").replace(/\D/g, "");
}

/**
 * کلید تطبیق شمارهٔ تماس: ۱۰ رقم آخر (پس از حذف جداکننده‌ها).
 * ۰۹۱۲…، +۹۸۹۱۲… و ۰۰۹۸۹۱۲… همه یک کلید می‌دهند.
 */
function phoneMatchKey(value?: string | null): string {
  const digits = phoneDigits(value);
  return digits.length >= 10 ? digits.slice(-10) : "";
}

/** پیش‌فاکتور فقط در وضعیت پیش‌نویس/ارسال‌شده قابل تبدیل است */
function proformaCanConvert(status: string): boolean {
  return status === "draft" || status === "sent";
}

function proformaCanCancel(status: string): boolean {
  return status !== "converted" && status !== "cancelled";
}

/**
 * فاکتورهای صادر شده — لیست یکپارچهٔ فاکتورهای رسمی، عادی (سفارش‌های بدون
 * فاکتور رسمی) و پیش‌فاکتورها با جستجو، فیلتر نوع و بازهٔ تاریخ شمسی.
 */
export function AdminIssuedInvoicesPanel({
  initialTab = "sales",
}: {
  /** تب اولیه از آدرس (مثلاً ?tab=purchases بعد از لغو ویرایش فاکتور خرید) */
  initialTab?: InvoiceListTab;
} = {}) {
  const { t, locale, formatDate } = useLocale();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const amountColumnHeader = `${t("admin.amount")} (${unitLabel})`;

  const orders = useAdminOrders();
  const invoices = useInvoices();
  const proformas = useProformas();

  const cancelInvoice = useCancelInvoice();
  const proformaAction = useProformaAction();

  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<IssuedKindFilter>("all");
  const [listTab, setListTab] = useState<InvoiceListTab>(initialTab);
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [pdfBusy, setPdfBusy] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OfficialInvoiceRow | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [actionError, setActionError] = useState("");
  /** مودال اطلاعات کاربر — کلیک روی نام کاربر در جدول */
  const [customerInfo, setCustomerInfo] = useState<InvoiceCustomerInfo | null>(
    null
  );
  /** مودال چاپ پیش‌فاکتور */
  const [printProformaId, setPrintProformaId] = useState<number | null>(null);
  const [printInvoiceId, setPrintInvoiceId] = useState<number | null>(null);
  const invoicePrintPreview = useInvoicePrintPreview(printInvoiceId);
  /** رسید سفارش عادی — چاپ/دانلود */
  const [receiptTarget, setReceiptTarget] = useState<{
    orderNumber: string;
    action: OrderReceiptAction;
  } | null>(null);
  /** ابطال سفارش عادی */
  const [cancelOrderTarget, setCancelOrderTarget] = useState<IssuedInvoiceRow | null>(
    null
  );
  const [cancelOrderReason, setCancelOrderReason] = useState("");
  const [cancelOrderError, setCancelOrderError] = useState("");
  const updateOrderStatus = useUpdateAdminOrderStatus();
  const calendarBtnRef = useRef<HTMLButtonElement>(null);
  const calendarPopoverRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  /** ریشهٔ فرم — مرکز افقی پاپ‌آور تقویم نسبت به فرم (نه ویوپورت) */
  const panelRootRef = useRef<HTMLDivElement>(null);
  const [calendarPopoverStyle, setCalendarPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  // پاپ‌اور تقویم بازه‌ای: بستن با Escape یا کلیک بیرون (بدون قفل اسکرول)
  useEffect(() => {
    if (!dateRangeOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDateRangeOpen(false);
    }
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (calendarPopoverRef.current?.contains(target)) return;
      if (calendarBtnRef.current?.contains(target)) return;
      setDateRangeOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onDocMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onDocMouseDown);
    };
  }, [dateRangeOpen]);

  // بستن پاپ‌اور ← پاک‌سازی موقعیت — حین رندر (جایگزین set در useLayoutEffect)
  const [prevRangeOpen, setPrevRangeOpen] = useState(false);
  if (dateRangeOpen !== prevRangeOpen) {
    setPrevRangeOpen(dateRangeOpen);
    if (!dateRangeOpen) {
      setCalendarPopoverStyle(null);
    }
  }

  // موقعیت پاپ‌آور تقویم — زیر آیکون تقویم، وسط‌چین نسبت به فرم، با فاصله از لبه‌های صفحه
  useLayoutEffect(() => {
    if (!dateRangeOpen) return;
    const rect = calendarBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = 300;
    const estimatedHeight = 400;
    const rootRect = panelRootRef.current?.getBoundingClientRect();
    let left = rootRect
      ? rootRect.left + rootRect.width / 2 - width / 2
      : rect.left + rect.width / 2 - width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let top = rect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - estimatedHeight - 6);
    }
    setCalendarPopoverStyle({ top, left, width });
  }, [dateRangeOpen]);

  const isLoading =
    orders.isLoading || invoices.isLoading || proformas.isLoading;
  const isError = orders.isError && invoices.isError && proformas.isError;

  // ?? [] در هر رندر آرایهٔ جدید می‌سازد و deps useMemo پایین‌ را ناپایدار می‌کند — ممویزه شد
  const invoiceRows = useMemo(() => invoices.data ?? [], [invoices.data]);
  const proformaRows = useMemo(() => proformas.data ?? [], [proformas.data]);
  const orderRows = useMemo(() => orders.data ?? [], [orders.data]);

  const mergedRows = useMemo<IssuedInvoiceRow[]>(() => {
    // شماره سفارش‌هایی که فاکتور رسمی دارند — از لیست «عادی» حذف می‌شوند
    const officialOrderNumbers = new Set(
      invoiceRows
        .map((inv) => inv.order?.order_number)
        .filter((n): n is string => Boolean(n))
    );

    const official: IssuedInvoiceRow[] = invoiceRows.map((inv) => ({
      id: `official-${inv.id}`,
      kind: "official" as const,
      number: inv.invoice_number,
      orderNumber: inv.order?.order_number,
      customer: inv.buyer_full_name || inv.buyer_phone || "—",
      amount: inv.final_amount,
      status: inv.status,
      date: inv.created_at,
      invoice: inv,
    }));

    // پیش‌فاکتور تبدیل‌شده به فاکتور/سفارش دیگر نباید در لیست بماند —
    // خود سفارش/فاکتور جدید جداگانه در همین لیست نمایش داده می‌شود.
    const proformaList: IssuedInvoiceRow[] = proformaRows
      .filter((p) => p.status !== "converted" && !p.converted_order_id)
      .map((p) => ({
        id: `proforma-${p.id}`,
        kind: "proforma" as const,
        number: p.proforma_number,
        orderNumber: p.converted_order_id
          ? orderRows.find((o: MockAdminOrder) => o.id === p.converted_order_id)
              ?.order_number
          : undefined,
        customer: p.buyer_name || p.buyer_phone || "—",
        amount: p.final_amount,
        status: p.status,
        date: p.created_at,
        proforma: p,
      }));

    const normal: IssuedInvoiceRow[] = orderRows
      .filter((o: MockAdminOrder) => !officialOrderNumbers.has(o.order_number))
      .map((o) => ({
        id: `normal-${o.id}`,
        kind: "normal" as const,
        number: o.order_number,
        orderNumber: o.order_number,
        orderId: o.id,
        orderUser: o.user ?? null,
        customer: o.customer,
        amount: o.total,
        status: o.status,
        date: o.created_at,
      }));

    return [...official, ...proformaList, ...normal].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [invoiceRows, proformaRows, orderRows]);

  /** شماره‌های موبایل یکتای ستون مشتری — برای تبدیل به نام کاربر ثبت‌شده */
  const customerPhoneKeys = useMemo(() => {
    const set = new Set<string>();
    for (const row of mergedRows) {
      if (!isPhoneLike(row.customer)) continue;
      const key = phoneMatchKey(row.customer);
      if (key) set.add(key);
    }
    return [...set];
  }, [mergedRows]);

  /**
   * جستجوی سبک هر شماره در فهرست مشتریان POS (`/admin/pos/customers?q=`).
   *
   * چرا این endpoint و نه لیست کاربران: لیست کاربران صفحه‌بندی دارد و فقط
   * صفحهٔ اول (یا سقف درخواستی) را می‌دید؛ مشتری قدیمیِ خارج از آن صفحه پیدا
   * نمی‌شد. این مسیر فقط ستون‌های لازم را می‌خواند و شماره را در کل جدول
   * کاربران جستجو می‌کند؛ همان مسیری که خود صندوق فروش برای شناسایی مشتری
   * استفاده می‌کند. نتیجه هر شماره کش می‌شود تا ردیف‌های تکراری درخواست دوباره نزنند.
   */
  const customerPhoneLookups = useQueries({
    queries: customerPhoneKeys.map((phoneKey) => ({
      queryKey: ["admin", "issued-invoices-customer", phoneKey],
      queryFn: () => findPosCustomerByPhone(phoneKey),
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: false,
    })),
  });

  /** ۱۰ رقم آخر شماره → نام و نام خانوادگی صاحبش (اگر کاربر ثبت‌شده باشد) */
  const customerNameByPhone = new Map<string, string>();
  customerPhoneKeys.forEach((phoneKey, index) => {
    const match = customerPhoneLookups[index]?.data;
    const name = match?.name?.trim();
    if (match && name && phoneMatchKey(name) !== phoneKey) {
      customerNameByPhone.set(phoneKey, name);
    }
  });

  const filteredRows = useMemo(() => {
    const q = normalizeAdminSearchText(search);
    return mergedRows.filter((row) => {
      if (kindFilter !== "all" && row.kind !== kindFilter) return false;
      const day = row.date.slice(0, 10);
      if (appliedFrom && day < appliedFrom) return false;
      if (appliedTo && day > appliedTo) return false;
      if (!q) return true;
      const statusLabel = statusLabelFor(row, t);
      const haystack = normalizeAdminSearchText(
        [row.number, row.customer, row.status, statusLabel]
          .filter(Boolean)
          .join(" ")
      );
      return haystack.includes(q);
    });
  }, [mergedRows, kindFilter, appliedFrom, appliedTo, search, t]);

  function kindLabel(kind: IssuedKind): string {
    if (kind === "official") return t("admin.invoiceKindOfficial");
    if (kind === "proforma") return t("admin.invoiceKindProforma");
    return t("admin.invoiceKindNormal");
  }

  function statusLabelFor(
    row: Pick<IssuedInvoiceRow, "kind" | "status">,
    translate: (key: string) => string
  ): string {
    if (row.kind === "normal") {
      const label = translate(`status.${row.status}`);
      return label !== `status.${row.status}` ? label : row.status;
    }
    if (row.kind === "official") {
      if (row.status === "issued") return translate("admin.invoiceStatusIssued");
      if (row.status === "cancelled")
        return translate("admin.invoiceStatusCancelled");
      if (row.status === "refunded")
        return translate("admin.invoiceStatusRefunded");
      return row.status;
    }
    if (row.status === "draft") return translate("admin.invoiceStatusDraft");
    if (row.status === "sent") return translate("admin.invoiceStatusSent");
    if (row.status === "approved")
      return translate("admin.invoiceStatusApproved");
    if (row.status === "converted")
      return translate("admin.invoiceStatusConverted");
    if (row.status === "expired")
      return translate("admin.invoiceStatusExpired");
    if (row.status === "cancelled")
      return translate("admin.invoiceStatusCancelled");
    return row.status;
  }

  function statusLabel(row: IssuedInvoiceRow): string {
    return statusLabelFor(row, t);
  }

  /**
   * تشخیص «مقداری که در واقع شمارهٔ تماس است» — فروش گذری با نام خالی.
   * ارقام فارسی/عربی و جداکننده‌ها (+98، فاصله، خط تیره، پرانتز) نرمال می‌شوند.
   */
  function isPhoneLike(value?: string | null): boolean {
    if (!value) return false;
    const normalized = normalizeAmountDigits(value).trim();
    if (!/^[+\d\s()-]+$/.test(normalized)) return false; // حرف یعنی نام، نه شماره
    const digits = normalized.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
  }

  /**
   * متن ستون مشتری:
   * - اگر شمارهٔ تماس مال کاربر ثبت‌شده باشد → نام و نام خانوادگی
   * - اگر شماره باشد ولی کاربری پیدا نشود → شمارهٔ گروه‌بندی‌شده (۴-۳-۴) با
   *   ارقام زبان جاری، مثل فرم مشاهده اطلاعات کاربر
   * - غیر شماره (نام واقعی) → دست‌نخورده
   * `isPhone` برای قفل جهت LTR در نمایش شماره است؛ در متن RTL گروه‌های
   * شماره جابه‌جا (برعکس) دیده می‌شوند.
   */
  function customerDisplay(value: string): { text: string; isPhone: boolean } {
    if (!isPhoneLike(value)) return { text: value, isPhone: false };
    const registeredName = customerNameByPhone.get(phoneMatchKey(value));
    if (registeredName) return { text: registeredName, isPhone: false };
    return {
      text: formatMobileForDisplay(phoneDigits(value), locale),
      isPhone: true,
    };
  }

  /** اطلاعات کاربر هر ردیف — از فیلدهای خریدار فاکتور/پیش‌فاکتور یا کاربر سفارش */
  function customerInfoFor(row: IssuedInvoiceRow): InvoiceCustomerInfo {
    // اگر «نام» در واقع شماره موبایل ذخیره شده، به فیلد موبایل منتقل می‌شود
    const splitPhoneFromName = (
      name: string | null | undefined,
      phone: string | null | undefined
    ): { name: string; phone: string | null } => {
      if (isPhoneLike(name)) {
        return { name: "", phone: phone || name || null };
      }
      return { name: name ?? "", phone: phone ?? null };
    };

    if (row.kind === "official" && row.invoice) {
      const split = splitPhoneFromName(
        row.invoice.buyer_full_name,
        row.invoice.buyer_phone
      );
      return {
        name: split.name,
        phone: split.phone,
        nationalCode: row.invoice.buyer_national_code,
      };
    }
    if (row.kind === "proforma" && row.proforma) {
      const split = splitPhoneFromName(
        row.proforma.buyer_name,
        row.proforma.buyer_phone
      );
      return {
        name: split.name,
        phone: split.phone,
        nationalCode: row.proforma.buyer_national_code ?? null,
      };
    }
    const split = splitPhoneFromName(
      row.customer,
      row.orderUser?.phone ?? null
    );
    return {
      name: split.name,
      phone: split.phone,
      nationalCode: row.orderUser?.national_code ?? null,
    };
  }

  const handlePdf = async (row: IssuedInvoiceRow) => {
    if (!row.invoice) return;
    setPdfBusy(row.invoice.id);
    try {
      await downloadInvoicePdf(row.invoice.id, row.invoice.invoice_number);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("admin.invoicePdfError")
      );
    } finally {
      setPdfBusy(null);
    }
  };

  const submitCancel = () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) return;
    cancelInvoice.mutate(
      { id: cancelTarget.id, reason: cancelReason.trim() },
      {
        onSuccess: () => {
          setCancelTarget(null);
          setCancelReason("");
          setActionError("");
          toast.success(t("admin.invoiceCancelSuccess"));
        },
        onError: (e: Error) => setActionError(e.message),
      }
    );
  };

  const runProformaAction = (
    row: IssuedInvoiceRow,
    action: "convert" | "cancel"
  ) => {
    if (!row.proforma) return;
    setActionError("");
    proformaAction.mutate(
      { id: row.proforma.id, action },
      {
        onSuccess: () =>
          toast.success(
            action === "convert"
              ? t("admin.proformaConvertSuccess")
              : t("admin.proformaCancelSuccess")
          ),
        onError: (e: Error) => setActionError(e.message),
      }
    );
  };

  const dateRangeActive = Boolean(appliedFrom || appliedTo);

  const columns = [
    {
      key: "kind",
      header: t("admin.invoiceKindColumn"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[18%] max-lg:px-0.5",
      render: (r: IssuedInvoiceRow) => (
        <span
          className={`badge-center inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-dana-medium max-lg:px-1.5 max-lg:text-[9px] ${KIND_BADGE_CLASS[r.kind]}`}
        >
          {kindLabel(r.kind)}
        </span>
      ),
    },
    {
      key: "number",
      header: t("admin.orderNumber"),
      align: "left" as const,
      className: "min-w-0 px-1 whitespace-nowrap",
      render: (r: IssuedInvoiceRow) => {
        // پیش‌فاکتور: کلیک روی شماره → باز شدن در فرم فروش حضوری برای ویرایش
        if (r.kind === "proforma" && r.proforma) {
          return (
            <button
              type="button"
              dir="ltr"
              title={t("admin.invoiceOpenProformaInPos")}
              onClick={() =>
                router.push(`/admin/pos?proforma=${r.proforma?.id ?? ""}`, {
                  scroll: false,
                })
              }
              className="inline-block max-w-full cursor-pointer truncate text-left text-orange-300 transition hover:text-orange-400 max-lg:max-w-full max-lg:text-xs"
            >
              {r.number}
            </button>
          );
        }
        if (r.orderNumber) {
          return (
            <button
              type="button"
              dir="ltr"
              onClick={() =>
                router.push(
                  `/admin/orders/${encodeURIComponent(r.orderNumber ?? "")}`,
                  { scroll: false }
                )
              }
              className="inline-block max-w-full cursor-pointer truncate text-left text-orange-300 transition hover:text-orange-400 max-lg:max-w-full max-lg:text-xs"
            >
              {r.number}
            </button>
          );
        }
        return (
          <span
            dir="ltr"
            className="inline-block max-w-full truncate text-left text-orange-300 max-lg:max-w-full max-lg:text-xs"
          >
            {r.number}
          </span>
        );
      },
    },
    {
      key: "customer",
      header: t("admin.customer"),
      align: "start" as const,
      className:
        "min-w-0 px-1 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
      render: (r: IssuedInvoiceRow) => {
        const customer = customerDisplay(r.customer);
        return (
          <button
            type="button"
            title={t("admin.invoiceCustomerInfoTitle")}
            onClick={() => setCustomerInfo(customerInfoFor(r))}
            className="inline-block max-w-full cursor-pointer truncate text-start transition hover:text-orange-400 max-lg:hidden lg:inline"
          >
            {customer.isPhone ? (
              <span dir="ltr">{customer.text}</span>
            ) : (
              customer.text
            )}
          </button>
        );
      },
    },
    {
      key: "amount",
      header: amountColumnHeader,
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[22%] max-lg:px-1",
      render: (r: IssuedInvoiceRow) => <span>{formatMoneyNoUnit(r.amount)}</span>,
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[18%] max-lg:px-0.5",
      render: (r: IssuedInvoiceRow) => (
        <span
          className={`badge-center inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-dana-medium max-lg:px-1.5 max-lg:text-[9px] ${statusBadgeClass(
            r.status
          )}`}
        >
          {statusLabel(r)}
        </span>
      ),
    },
    {
      key: "date",
      header: t("admin.date"),
      align: "center" as const,
      className:
        "min-w-0 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
      render: (r: IssuedInvoiceRow) => (
        // تاریخ در خط اول، ساعت در خط بعدی زیر آن
        <span className="inline-flex flex-col items-center gap-0.5 leading-tight">
          <span dir="ltr" className="tabular-nums">
            {formatDate(r.date)}
          </span>
          <span
            dir="ltr"
            className="text-xs tabular-nums text-gray-400 dark:text-gray-500"
          >
            {formatTimeByLocale(r.date, locale)}
          </span>
        </span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      // عرض ستون ثابت: یک دکمه تمام عرض ستون، دو یا سه دکمه به طور مساوی
      // تقسیم می‌شوند (admin-action-btn--grow) و لبهٔ آخر با پدینگ ۲۰px از
      // بوردر جدول می‌ماند.
      className:
        "min-w-0 whitespace-nowrap max-lg:w-[24%] max-lg:px-0.5 lg:w-[16rem] lg:min-w-[16rem] lg:max-w-[16rem]",
      render: (r: IssuedInvoiceRow) => {
        const rowClass =
          "flex w-full flex-wrap items-center justify-center gap-1 lg:flex-nowrap";
        const btnClass = (variant: string) =>
          `${variant} admin-action-btn--grow min-w-0 max-lg:px-1 max-lg:text-[10px] max-lg:leading-tight`;

        if (r.kind === "normal" && r.orderNumber) {
          const orderNumber = r.orderNumber;
          const canCancel = availableOrderStatusActions(
            r.status as OrderStatus
          ).includes("canceled");
          return (
            <div className={rowClass}>
              <button
                type="button"
                onClick={() =>
                  setReceiptTarget({ orderNumber, action: "print" })
                }
                className={btnClass(ADMIN_ACTION_NEUTRAL)}
              >
                {t("admin.invoicePrintTitle")}
              </button>
              <button
                type="button"
                onClick={() =>
                  setReceiptTarget({ orderNumber, action: "download" })
                }
                className={btnClass(ADMIN_ACTION_NEUTRAL)}
              >
                {t("admin.invoiceActionDownload")}
              </button>
              {canCancel && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelOrderTarget(r);
                    setCancelOrderReason("");
                    setCancelOrderError("");
                  }}
                  className={btnClass(ADMIN_ACTION_DANGER)}
                >
                  {t("admin.invoiceActionCancel")}
                </button>
              )}
            </div>
          );
        }
        if (r.kind === "official" && r.invoice) {
          const invoice = r.invoice;
          return (
            <div className={rowClass}>
              <button
                type="button"
                disabled={printInvoiceId === invoice.id}
                onClick={() => setPrintInvoiceId(invoice.id)}
                className={btnClass(ADMIN_ACTION_NEUTRAL)}
              >
                {t("admin.invoicePrintTitle")}
              </button>
              <button
                type="button"
                disabled={pdfBusy === invoice.id}
                onClick={() => handlePdf(r)}
                className={btnClass(ADMIN_ACTION_NEUTRAL)}
              >
                {pdfBusy === invoice.id ? "…" : t("admin.invoiceActionDownload")}
              </button>
              {invoice.status === "issued" && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(invoice);
                    setCancelReason("");
                    setActionError("");
                  }}
                  className={btnClass(ADMIN_ACTION_DANGER)}
                >
                  {t("admin.invoiceActionCancel")}
                </button>
              )}
            </div>
          );
        }
        if (r.kind === "proforma" && r.proforma) {
          return (
            <div className={rowClass}>
              <button
                type="button"
                onClick={() => setPrintProformaId(r.proforma?.id ?? null)}
                className={btnClass(ADMIN_ACTION_NEUTRAL)}
              >
                {t("admin.invoicePrintTitle")}
              </button>
              {proformaCanConvert(r.status) && (
                <button
                  type="button"
                  disabled={proformaAction.isPending}
                  // تبدیل از طریق فرم فروش حضوری انجام می‌شود — اطلاعات خریدار
                  // کامل می‌شود و بعد از ثبت سفارش، پیش‌فاکتور تبدیل‌شده می‌شود
                  onClick={() =>
                    router.push(`/admin/pos?proforma=${r.proforma?.id ?? ""}`, {
                      scroll: false,
                    })
                  }
                  className={btnClass(ADMIN_ACTION_SUCCESS)}
                >
                  {t("admin.invoiceActionConvertShort")}
                </button>
              )}
              {proformaCanCancel(r.status) && (
                <button
                  type="button"
                  disabled={proformaAction.isPending}
                  onClick={() => runProformaAction(r, "cancel")}
                  className={btnClass(ADMIN_ACTION_DANGER)}
                >
                  {t("admin.invoiceActionCancel")}
                </button>
              )}
            </div>
          );
        }
        return <span className="text-gray-400">—</span>;
      },
    },
  ];

  const tabBar = (
    <div className="flex shrink-0 gap-2" role="tablist">
      {INVOICE_LIST_TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={listTab === item.id}
          onClick={() => setListTab(item.id)}
          className={`flex-1 cursor-pointer rounded-xl py-2 text-center text-sm font-dana-medium transition-all ${
            listTab === item.id
              ? "bg-orange-300 text-zinc-800 dark:text-zinc-900"
              : "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400"
          }`}
        >
          {t(item.labelKey)}
        </button>
      ))}
    </div>
  );

  // تب خرید: لیست کامل فاکتورهای خرید (همه تاریخ ها) با همان ستون های خودش
  if (listTab === "purchases") {
    return (
      <div ref={panelRootRef} className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.issuedInvoices")}
          </h2>
        </div>
        <AdminPurchaseInvoicesListTab tabs={tabBar} />
      </div>
    );
  }

  return (
    <div ref={panelRootRef} className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.issuedInvoices")}
        </h2>
      </div>

      <div className="shrink-0 space-y-2">
        <AdminPanelSearchBar
          value={search}
          onChange={setSearch}
          placeholder={t("admin.issuedInvoicesSearchPlaceholder")}
          placeholderMobile={t("admin.issuedInvoicesSearchPlaceholderShort")}
          endAction={
            <button
              ref={calendarBtnRef}
              type="button"
              aria-expanded={dateRangeOpen}
              aria-label={t("admin.invoiceDateTitle")}
              title={t("admin.invoiceDateTitle")}
              onClick={() => setDateRangeOpen((open) => !open)}
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                dateRangeActive
                  ? "text-orange-400 dark:text-orange-300"
                  : "text-gray-400 hover:bg-gray-100 hover:text-orange-400 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300"
              }`}
            >
              <Icon name="calendar" className="h-4 w-4" />
            </button>
          }
          trailing={
            <AdminPanelSearchStatusFilters
              filters={KIND_FILTERS}
              value={kindFilter}
              onChange={setKindFilter}
              getLabel={(filter) =>
                filter === "all"
                  ? t("admin.invoiceFilterAll")
                  : kindLabel(filter)
              }
              ariaLabel={t("admin.issuedInvoices")}
            />
          }
        />

        {dateRangeOpen &&
          calendarPopoverStyle &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              ref={calendarPopoverRef}
              className="fixed z-[200]"
              style={{
                top: calendarPopoverStyle.top,
                left: calendarPopoverStyle.left,
                width: calendarPopoverStyle.width,
              }}
            >
              <AdminMd3DateRangePicker
                locale={locale}
                promptLabel={t("admin.invoiceDateRangePrompt")}
                onApply={(fromIso, toIso) => {
                  setAppliedFrom(fromIso);
                  setAppliedTo(toIso);
                  setDateRangeOpen(false);
                }}
                onClear={() => {
                  setAppliedFrom("");
                  setAppliedTo("");
                  setDateRangeOpen(false);
                }}
                onCancel={() => setDateRangeOpen(false)}
              />
            </div>,
            document.body
          )}
      </div>

      {tabBar}

      {cancelTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
            onClick={() => !cancelInvoice.isPending && setCancelTarget(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-2xl dark:bg-zinc-900"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
                {t("admin.invoiceCancelConfirmTitle")}{" "}
                <span dir="ltr">{cancelTarget.invoice_number}</span> —{" "}
                {t("admin.invoiceCancelReverseNote")}
              </p>
              <input
                type="text"
                autoFocus
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && cancelReason.trim() && !cancelInvoice.isPending)
                    submitCancel();
                }}
                placeholder={t("admin.invoiceCancelReasonPlaceholder")}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={cancelInvoice.isPending || !cancelReason.trim()}
                  onClick={submitCancel}
                  className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl bg-red-500 px-4 py-2 text-sm font-dana-medium text-white transition-all hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cancelInvoice.isPending ? "…" : t("admin.invoiceActionCancel")}
                </button>
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className={`${ADMIN_SECONDARY_ACTION_CLASS} min-h-[38px] justify-center`}
                >
                  {t("common.cancel")}
                </button>
              </div>
              {actionError && (
                <p className="mt-2 text-xs font-dana text-red-500">{actionError}</p>
              )}
            </div>
          </div>,
          document.body
        )}

      {actionError && !cancelTarget && (
        <p className="shrink-0 text-xs font-dana text-red-500">{actionError}</p>
      )}

      <PanelLoadState
        isLoading={isLoading}
        isError={isError}
        hasData={!isError}
        onRetry={() => {
          orders.refetch();
          invoices.refetch();
          proformas.refetch();
        }}
        errorMessageKey="common.error"
      >
        <AdminListWithScrollbarRail
          contentKey={`${kindFilter}-${search}-${appliedFrom}-${appliedTo}-${filteredRows.length}`}
          snapOnMobile
        >
          {/* compact فقط بدنه را فشرده می‌کند؛ ارتفاع ردیف هدر مثل فرم‌های
              غیرفشرده نگه داشته می‌شود */}
          <DataTable<IssuedInvoiceRow>
            columns={columns}
            data={filteredRows}
            emptyMessage={t("admin.issuedInvoicesEmpty")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            compact
            tableClassName="min-w-[32rem] [&_thead_th]:py-3.5"
          />
        </AdminListWithScrollbarRail>
      </PanelLoadState>

      <AdminInvoiceCustomerInfoModal
        info={customerInfo}
        onClose={() => setCustomerInfo(null)}
      />

      <AdminProformaPrint
        proformaId={printProformaId}
        open={printProformaId !== null}
        onClose={() => setPrintProformaId(null)}
      />

      <PosInvoicePrint
        order={invoicePrintPreview.data ?? null}
        open={printInvoiceId !== null}
        loading={invoicePrintPreview.isLoading}
        error={
          invoicePrintPreview.error instanceof Error
            ? invoicePrintPreview.error.message
            : invoicePrintPreview.error
              ? t("admin.invoicePdfError")
              : null
        }
        onRetry={() => void invoicePrintPreview.refetch()}
        onClose={() => setPrintInvoiceId(null)}
      />

      <AdminOrderReceiptPrint
        key={receiptTarget?.orderNumber ?? "closed"}
        orderNumber={receiptTarget?.orderNumber ?? null}
        autoAction={receiptTarget?.action ?? null}
        onClose={() => setReceiptTarget(null)}
      />

      {cancelOrderTarget && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          onClick={() => !updateOrderStatus.isPending && setCancelOrderTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-2xl dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
              ابطال سفارش <span dir="ltr">{cancelOrderTarget.orderNumber}</span>؟ موجودی
              کالا و مبلغ پرداختی برگشت داده می‌شود.
            </p>
            <input
              type="text"
              autoFocus
              value={cancelOrderReason}
              onChange={(e) => setCancelOrderReason(e.target.value)}
              placeholder="دلیل ابطال (اختیاری)"
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={updateOrderStatus.isPending}
                onClick={() => {
                  if (!cancelOrderTarget.orderId) return;
                  updateOrderStatus.mutate(
                    {
                      orderId: cancelOrderTarget.orderId,
                      status: "canceled",
                      comment: cancelOrderReason.trim() || undefined,
                    },
                    {
                      onSuccess: () => {
                        setCancelOrderTarget(null);
                        toast.success(t("admin.orderCanceledToast"));
                      },
                      onError: (e) => setCancelOrderError(e.message),
                    }
                  );
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl bg-red-500 px-4 py-2 text-sm font-dana-medium text-white transition-all hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {updateOrderStatus.isPending ? "…" : "ابطال"}
              </button>
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className={`${ADMIN_SECONDARY_ACTION_CLASS} min-h-[38px] justify-center`}
              >
                {t("common.cancel")}
              </button>
            </div>
            {cancelOrderError && (
              <p className="mt-2 text-xs font-dana text-red-500">{cancelOrderError}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
