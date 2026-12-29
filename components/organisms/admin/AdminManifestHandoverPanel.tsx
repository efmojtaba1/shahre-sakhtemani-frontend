"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminPrintIcon } from "@/components/atoms/icons/AdminPrintIcon";
import { TaskViewIcon } from "@/components/atoms/icons/TaskViewIcon";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminOrderDetailPanel } from "@/components/organisms/admin/AdminOrderDetailPanel";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { isValidIranMobile } from "@/lib/auth/validation";
import { applyGroupedPhoneDisplay, phoneDisplayValue } from "@/lib/phone-input-display";
import { shippingClassAllowsMethodType } from "@/lib/product-shipping-class";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, formatAmountDigits, normalizeAmountDigits } from "@/lib/i18n/format";
import {
  useAdminCourierEarnings,
  useAdminCouriers,
  useAdminManifests,
  useAdminManifestDetail,
  useHandoverManifest,
  usePackShipments,
  useReadyShipments,
  fetchReadyBySearch,
  type AdminCourierRow,
  type AdminManifest,
  type AdminReadyShipment,
} from "@/hooks/queries/use-admin-manifests";

/**
 * «تحویل به باربری» — سند تحویل بار (مانیفست).
 *
 * دو تب: «مرسوله‌های آماده» (فیلتر + انتخاب گروهی + ثبت نام باربری/بارنامه) و
 * «سندهای تحویل» (سابقه + برگهٔ چاپی). ثبت تحویل همان وضعیت shipped را روی
 * همهٔ مرسوله‌های انتخاب‌شده می‌نشاند و سند را برای پیگیری گم/مرجوع نگه می‌دارد.
 */

type Tab = "ready" | "manifests" | "couriers";

/** ردیف جدول به `id` نیاز دارد؛ شناسهٔ ردیف همان شناسهٔ مرسوله است. */
type ReadyRow = AdminReadyShipment & { id: number };

const FIELD =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";
const LABEL = "text-xs font-dana text-zinc-500 dark:text-zinc-400";
const PRIMARY =
  "h-11 cursor-pointer rounded-xl bg-orange-500 px-4 text-sm font-dana text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";

const TAB_CLASS =
  "min-w-0 flex-1 cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap rounded-xl px-2 py-1.5 text-center text-xs font-dana-medium transition-all lg:text-sm";
const TAB_ACTIVE_CLASS = "bg-orange-300 text-zinc-800 dark:text-zinc-900";
const TAB_IDLE_CLASS = "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400";

const TABS: { id: Tab; label: string }[] = [
  { id: "ready", label: "ارسال مرسوله‌ها" },
  { id: "manifests", label: "سندهای تحویل (مانیفست)" },
  { id: "couriers", label: "طلب پیک‌ها" },
];

/** برچسب‌های گروه‌بندی فرم ارسال گروهی (هم‌ارز اینام‌های بک‌اند). */
const METHOD_TYPE_LABELS: Record<string, string> = {
  post: "سرویس پستی",
  courier: "پیک موتوری",
  truck: "حمل سنگین",
  freight: "باربری",
  in_person: "تحویل حضوری",
  none: "بدون روش ارسال",
};

const SHIPPING_CLASS_LABELS: Record<string, string> = {
  light: "سبک",
  heavy: "سنگین",
  bulky: "حجیم",
  pickup_only: "فقط مراجعه",
  none: "بدون کلاس",
};

/**
 * هدر ستون یکه‌دار: واحد اندازه‌گیری در خط دوم و ریز می‌آید (همان الگوی لیست
 * تعرفه‌های مسافتی) تا عرض ستون برای واحد هدر بالا نرود و به ستون‌هایی که
 * واقعاً فضا می‌خواهند برسد.
 */
function unitHeader(title: string, unit: string) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span>{title}</span>
      <span className="text-[10px] font-normal text-gray-400 dark:text-gray-500">{unit}</span>
    </span>
  );
}

const FILTER_TRIGGER =
  "h-8 min-w-[7.5rem] rounded-xl border border-gray-200 bg-white px-2 text-xs font-dana text-zinc-600 dark:border-white/20 dark:bg-zinc-800 dark:text-zinc-200";

/** فیلدهای سند تحویل که پس از انتخاب مرسوله‌ها در مودال گرفته می‌شوند. */
type HandoverFields = {
  carrier_name: string;
  tracking_number: string;
  driver_name: string;
  driver_phone: string;
  courier_fee_override: string;
  courier_fee_note: string;
  note: string;
};

type HandoverFieldKey = keyof HandoverFields;

/**
 * شماره بارنامه یا کد رهگیری: ارقام فارسی/عربی به لاتین تبدیل، حروف بزرگ و
 * فاصله‌ها حذف می‌شوند. فقط عدد قبول نمی‌کنیم چون کد رهگیری بین‌المللی پست
 * (الگوی UPU S10) حرف دارد: مثلاً RR123456789IR؛ کد داخلی پست ۲۴ رقمی و
 * شماره بارنامهٔ باربری معمولاً عددی است.
 */
function normalizeTrackingNumber(raw: string): string {
  return normalizeAmountDigits(raw).replace(/\s+/g, "").toUpperCase().slice(0, 100);
}

const EMPTY_HANDOVER_FIELDS: HandoverFields = {
  carrier_name: "",
  tracking_number: "",
  driver_name: "",
  driver_phone: "",
  courier_fee_override: "",
  courier_fee_note: "",
  note: "",
};

export function AdminManifestHandoverPanel() {
  const { locale } = useLocale();
  const [tab, setTab] = useState<Tab>("ready");
  // تعداد انتخاب‌شدهٔ تب ارسال — بج دایره‌ای کنار عنوان، همان جای دکمهٔ بازگشت فرم‌های دیگر
  const [readySelectedCount, setReadySelectedCount] = useState(0);
  const handleReadySelection = useCallback((count: number) => setReadySelectedCount(count), []);
  const [openManifestId, setOpenManifestId] = useState<number | null>(null);
  // اگر «پرینت» زده شود، بعد از باز شدن سند چاپ خودکار انجام می‌شود
  const [printOnOpen, setPrintOnOpen] = useState(false);
  /** شماره سفارشی که جزئیات کاملش باز است (کلیک روی شماره سفارش) */
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  // جزئیات سفارش به جای کل پنل (هدر و تب ها هم می روند) تا فرم کامل دیده شود
  if (orderNumber) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminOrderDetailPanel orderNumber={orderNumber} onBack={() => setOrderNumber(null)} />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            ارسال گروهی سفارش
          </h2>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            مرسوله‌های آماده را بر اساس کلاس و روش ارسال فیلتر کنید، با اسکن یا انتخاب گروهی بردارید و سند تحویل (مانیفست) بسازید.
          </p>
        </div>
        {tab === "ready" && readySelectedCount > 0 && (
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-orange-500 px-2 text-xs font-bold text-white tabular-nums">
            {ensureDigitsForLocale(String(readySelectedCount), locale)}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {TABS.map((item, index) => (
          <span key={item.id} className="flex min-w-0 flex-1 items-center gap-1.5">
            {index > 0 && (
              <span className="h-4 w-px shrink-0 bg-gray-200 dark:bg-white/10" aria-hidden />
            )}
            <button
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={tab === item.id}
              className={`${TAB_CLASS} ${tab === item.id ? TAB_ACTIVE_CLASS : TAB_IDLE_CLASS}`}
            >
              {item.label}
            </button>
          </span>
        ))}
      </div>

      {tab === "ready" ? (
        <ReadyTab
          onDone={(manifestId) => {
            setPrintOnOpen(false);
            setOpenManifestId(manifestId);
            setTab("manifests");
          }}
          onOpenOrder={setOrderNumber}
          onSelectionChange={handleReadySelection}
        />
      ) : tab === "manifests" ? (
        <ManifestsTab
          openManifestId={openManifestId}
          onOpen={(id, print) => {
            setPrintOnOpen(Boolean(print));
            setOpenManifestId(id);
          }}
        />
      ) : (
        <CouriersTab />
      )}

      {openManifestId !== null && (
        <ManifestPrintModal
          manifestId={openManifestId}
          autoPrint={printOnOpen}
          onClose={() => setOpenManifestId(null)}
        />
      )}
    </div>
  );
}

/* ───────────────────────── تب ۱: مرسوله‌های آماده ───────────────────────── */

function ReadyTab({
  onDone,
  onOpenOrder,
  onSelectionChange,
}: {
  onDone: (manifestId: number) => void;
  onOpenOrder: (orderNumber: string) => void;
  /** تعداد انتخاب برای بج هدر */
  onSelectionChange: (count: number) => void;
}) {
  const { locale, formatDate } = useLocale();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  // وضعیت «آماده ارسال» فقط برچسب خوانا در جدول است؛ لیست کل مسیر پیش از ارسال را
  // نشان می‌دهد تا هیچ مرسوله‌ای پشت فیلتر پنهان نشود و دروازهٔ ارسال در ثبت سند اعمال شود.
  const STATUS_READY = "packed";
  const [shippingClass, setShippingClass] = useState("");
  const [methodType, setMethodType] = useState("");
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [selectAllFiltered, setSelectAllFiltered] = useState(false);
  const [scannedRows, setScannedRows] = useState<Record<number, AdminReadyShipment>>({});
  const [scannedCodes, setScannedCodes] = useState<string[]>([]);
  const [fields, setFields] = useState<HandoverFields>(EMPTY_HANDOVER_FIELDS);
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [skipped, setSkipped] = useState<{ shipment_id: number; reason: string }[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
      // با تغییر جستجو انتخاب‌ها پاک می‌شوند تا بارِ نامرئی ثبت نشود
      setSelected({});
      setSelectAllFiltered(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo(
    () => ({
      search,
      shipping_class: shippingClass || undefined,
      method_type: methodType || undefined,
    }),
    [search, shippingClass, methodType]
  );

  const { data, isLoading, isError, isFetching, refetch } = useReadyShipments({ page, ...filters });
  const rows: ReadyRow[] = useMemo(
    () => (data?.data ?? []).map((row) => ({ ...row, id: row.shipment_id })),
    [data]
  );
  const meta = data?.meta;
  const summary = data?.summary;
  const facets = data?.facets;
  const lastPage = meta?.last_page ?? 1;
  const total = meta?.total ?? rows.length;

  const handover = useHandoverManifest();
  const pack = usePackShipments();

  /** انتخاب‌شده‌ها: ردیف‌های دستی همین صفحه + هر چیز اسکن‌شده (مستقل از صفحه). */
  const pickedRows = useMemo(() => {
    const map = new Map<number, ReadyRow>();
    Object.values(scannedRows).forEach((row) =>
      map.set(row.shipment_id, { ...row, id: row.shipment_id })
    );
    rows.forEach((row) => {
      if (selected[row.shipment_id]) map.set(row.shipment_id, row);
    });
    return [...map.values()];
  }, [rows, selected, scannedRows]);

  // پیام لیست خالی باید بگوید داده کجاست: هیچ مرسوله‌ای نیست، مال فروشندگان
  // دیگر است، یا همه از مرحلهٔ ارسال گذشته‌اند.
  const pipelineHint = useMemo(() => {
    const pipeline = facets?.pipeline;
    if (!pipeline) return "";

    const count = (value: number) => ensureDigitsForLocale(String(value), locale);

    if (pipeline.all === 0) return "هنوز هیچ مرسوله‌ای در سامانه ثبت نشده است.";
    if (pipeline.platform === 0) {
      return `هیچ مرسوله‌ای به فروشگاه شما تعلق ندارد؛ ${count(pipeline.all)} مرسوله در سامانه مربوط به فروشندگان دیگر است.`;
    }

    return `همهٔ ${count(pipeline.platform)} مرسولهٔ فروشگاه شما از مرحلهٔ ارسال گذشته‌اند (ارسال‌شده، تحویل‌شده، لغوشده و…).`;
  }, [facets, locale]);

  const selectedCount = selectAllFiltered ? total : pickedRows.length;
  const selectedWeight = selectAllFiltered
    ? (summary?.total_weight_kg ?? 0)
    : pickedRows.reduce((sum, row) => sum + (row.weight_kg ?? 0), 0);

  const resetSelection = useCallback(() => {
    setSelected({});
    setScannedRows({});
    setScannedCodes([]);
    setSelectAllFiltered(false);
  }, []);

  // بج هدر با تعداد انتخاب هم‌گام می‌شود؛ با بسته شدن تب صفر می‌شود.
  useEffect(() => {
    onSelectionChange(selectedCount);
  }, [onSelectionChange, selectedCount]);

  useEffect(() => () => onSelectionChange(0), [onSelectionChange]);

  function changeClass(value: string) {
    setShippingClass(value);
    // روش انتخاب‌شده با کلاس جدید سازگار نیست => پاک شود تا لیست خالی نشود
    if (methodType && !shippingClassAllowsMethodType(value, methodType)) {
      setMethodType("");
    }
    setPage(1);
    setSelected({});
    setSelectAllFiltered(false);
  }

  function changeFilter(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setPage(1);
      setSelected({});
      // انتخاب‌های اسکن‌شده هم با تغییر فیلتر می‌مانند؛ فقط حالت «همه» ریست می‌شود
      setSelectAllFiltered(false);
    };
  }

  function clearFilters() {
    setShippingClass("");
    setMethodType("");
    setPage(1);
    setSelected({});
    setSelectAllFiltered(false);
  }

  function toggle(shipmentId: number) {
    // در حالت «همهٔ نتایج» استثنا کردن یک ردیف قابل ارسال به سرور نیست؛
    // برای حذف یک مورد، اول انتخاب همه را بردار.
    if (selectAllFiltered) return;

    setSelected((prev) => {
      const next = { ...prev };
      if (next[shipmentId]) delete next[shipmentId];
      else next[shipmentId] = true;
      return next;
    });
  }

  function toggleAll() {
    // چک‌باکس هدر = انتخاب همهٔ نتایج همین فیلتر (سراسری)، نه فقط صفحهٔ جاری
    setSelectAllFiltered((prev) => !prev);
    setSelected({});
  }

  /** جابه‌جایی صفحه با پاک شدن انتخاب‌های دستی تا بارِ نامرئی ثبت نشود. */
  function goToPage(next: number) {
    setSelected({});
    setPage(Math.max(1, next));
  }

  function setField(key: HandoverFieldKey, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  /** اسکن بارکد سفارش: مرسوله‌های آمادهٔ همان سفارش به بار اضافه می‌شوند. */
  async function handleScan(code: string) {
    const value = code.trim();
    if (!value) return;

    try {
      const result = await fetchReadyBySearch(value);
      if (result.length === 0) {
        toast.warning(`برای «${value}» مرسولهٔ آمادهٔ تحویل پیدا نشد.`);
        return;
      }

      const known = new Set(Object.keys(scannedRows).map(Number));
      const fresh = result.filter((row) => !known.has(row.shipment_id));
      if (fresh.length === 0) {
        toast.info("مرسوله‌های این بارکد قبلاً اسکن شده‌اند.");
        return;
      }

      setScannedRows((prev) => {
        const next = { ...prev };
        fresh.forEach((row) => {
          next[row.shipment_id] = row;
        });
        return next;
      });
      setScannedCodes((prev) => (prev.includes(value) ? prev : [...prev, value]));
      setSelected((prev) => {
        const next = { ...prev };
        fresh.forEach((row) => {
          next[row.shipment_id] = true;
        });
        return next;
      });
      toast.success(`${fresh.length} مرسوله از «${value}» به بار اضافه شد.`);
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  /** دکمهٔ پایین فرم: فیلدهای لازم سند در مودال باز می‌شوند. */
  function openFieldsForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    if (selectedCount === 0) {
      setFormError("حداقل یک مرسوله را انتخاب کنید.");
      return;
    }
    setSkipped([]);
    setFieldsOpen(true);
  }

  function closeFieldsForm() {
    // تا پایان درخواست بسته نمی‌شود تا نتیجه (سند ساخته‌شده) گم نشود
    if (handover.isPending) return;
    setFieldsOpen(false);
    setFormError("");
  }

  async function confirmHandover() {
    setFormError("");
    setSkipped([]);

    if (selectedCount === 0) {
      setFormError("حداقل یک مرسوله را انتخاب کنید.");
      return;
    }
    if (!fields.carrier_name.trim()) {
      setFormError("نام شرکت حمل (باربری/پست) را وارد کنید.");
      return;
    }
    if (fields.driver_phone.trim() && !isValidIranMobile(fields.driver_phone.trim())) {
      // همان قاعدهٔ فرم کاربران: پیام به‌صورت تست (Toast) می‌آید، نه متن زیر فیلد
      toast.error("شماره همراه راننده باید ۱۱ رقم و با ۰۹ شروع شود.");
      return;
    }

    try {
      const result = await handover.mutateAsync({
        ...(selectAllFiltered
          ? { select_all: true, filters }
          : { shipment_ids: pickedRows.map((row) => row.shipment_id) }),
        carrier_name: fields.carrier_name.trim(),
        tracking_number: fields.tracking_number.trim() || null,
        driver_name: fields.driver_name.trim() || null,
        driver_phone: fields.driver_phone.trim() || null,
        courier_fee_override: fields.courier_fee_override.trim()
          ? Number(normalizeAmountDigits(fields.courier_fee_override))
          : null,
        courier_fee_note: fields.courier_fee_note.trim() || null,
        note: fields.note.trim() || null,
      });

      toast.success(result.message);
      setFields((prev) => ({
        ...prev,
        tracking_number: "",
        note: "",
        courier_fee_override: "",
        courier_fee_note: "",
      }));

      if (result.skipped.length > 0) {
        setSkipped(result.skipped);
        // آنچه تحویل رفت از انتخاب خارج می‌شود تا تلاش دوباره دوباره ارسالش نکند.
        if (!selectAllFiltered) {
          const skippedIds = new Set(result.skipped.map((row) => row.shipment_id));
          const handedIds = pickedRows
            .map((row) => row.shipment_id)
            .filter((id) => !skippedIds.has(id));

          setSelected((prev) => {
            const next = { ...prev };
            handedIds.forEach((id) => delete next[id]);
            return next;
          });
          setScannedRows((prev) => {
            const next = { ...prev };
            handedIds.forEach((id) => delete next[id]);
            return next;
          });
        }
        toast.warning(`${result.skipped.length} مرسوله تحویل نشد — دلیلش در همین پنجره آمده است.`);
        return;
      }

      resetSelection();
      setFieldsOpen(false);
      onDone(result.data.id);
    } catch (err) {
      const message = toApiError(err).message;
      setFormError(message);
      toast.error(message);
    }
  }

  async function packSelected() {
    setFormError("");
    const count = selectAllFiltered ? total : pickedRows.length;
    if (count === 0) {
      setFormError("حداقل یک مرسوله را انتخاب کنید.");
      return;
    }

    try {
      const result = await pack.mutateAsync(
        selectAllFiltered
          ? { select_all: true, filters }
          : { shipment_ids: pickedRows.map((row) => row.shipment_id) }
      );
      toast.success(result.message);
      if (result.skipped.length > 0) {
        toast.warning(`${result.skipped.length} مرسوله بسته‌بندی نشد.`);
      }
      resetSelection();
    } catch (err) {
      const message = toApiError(err).message;
      setFormError(message);
      toast.error(message);
    }
  }

  const filterOptions = useMemo(() => {
    const withCount = (label: string, count?: number) =>
      count && count > 0 ? `${label} (${ensureDigitsForLocale(String(count), locale)})` : label;

    // فهرست از خود برچسب‌های ثابت ساخته می‌شود (مثل وضعیت)، نه از کلیدهای پاسخ API؛
    // وگرنه با پاسخ قدیمی یا بی‌مرسوله، لیست خالی می‌ماند. عدد فقط وقتی هست که مرسوله‌ای باشد.
    const classOptions = [
      { value: "", label: "همهٔ کلاس‌ها" },
      ...Object.keys(SHIPPING_CLASS_LABELS)
        // «بدون کلاس» فقط وقتی هست که واقعاً مرسولهٔ کلاس‌نشده (دادهٔ قدیمی) باشد
        .filter((value) => value !== "none" || (facets?.shipping_classes?.none ?? 0) > 0)
        .map((value) => ({
          value,
          label: withCount(SHIPPING_CLASS_LABELS[value], facets?.shipping_classes[value]),
        })),
    ];

    const typeOptions = [
      { value: "", label: "همهٔ روش‌ها" },
      ...Object.keys(METHOD_TYPE_LABELS)
        // «بدون روش ارسال» به کلاس ربطی ندارد و فقط وقتی هست که چنین مرسوله ای باشد
        .filter((value) =>
          value === "none"
            ? (facets?.method_types?.none ?? 0) > 0
            : shippingClassAllowsMethodType(shippingClass, value)
        )
        .map((value) => ({
          value,
          label: withCount(METHOD_TYPE_LABELS[value], facets?.method_types[value]),
        })),
    ];

    return { classOptions, typeOptions };
  }, [facets, locale, shippingClass]);

  const columns: DataTableColumn<ReadyRow>[] = useMemo(
    () => [
      {
        key: "select",
        header: (
          <input
            type="checkbox"
            aria-label="انتخاب همهٔ نتایج این فیلتر"
            checked={selectAllFiltered}
            onChange={toggleAll}
            className="h-4 w-4 cursor-pointer accent-orange-500"
          />
        ),
        align: "center",
        className: "w-10 px-2",
        render: (row) => (
          <input
            type="checkbox"
            aria-label={`انتخاب مرسوله ${row.tracking_code ?? row.shipment_id}`}
            checked={selectAllFiltered || Boolean(selected[row.shipment_id])}
            disabled={selectAllFiltered}
            onChange={() => toggle(row.shipment_id)}
            onClick={(e) => e.stopPropagation()}
            className="h-4 w-4 cursor-pointer accent-orange-500"
          />
        ),
      },
      {
        key: "tracking_code",
        header: "کد مرسوله",
        align: "start",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="num text-xs font-dana-medium text-zinc-700 dark:text-white" dir="ltr">
            {row.tracking_code ?? `#${row.shipment_id}`}
          </span>
        ),
      },
      {
        key: "order",
        header: "سفارش",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => {
          const number = row.order_number;
          if (!number) {
            return <span className="text-xs text-zinc-400 dark:text-zinc-500">—</span>;
          }
          return (
            <button
              type="button"
              // ردیف کلیک پذیر است (انتخاب)؛ نباید با باز کردن جزئیات قفل شود
              onClick={(e) => {
                e.stopPropagation();
                onOpenOrder(number);
              }}
              className="num cursor-pointer text-xs text-orange-600 hover:underline dark:text-orange-300"
            >
              {number}
            </button>
          );
        },
      },
      {
        key: "receiver",
        header: "گیرنده",
        align: "start",
        // نام کوتاه می‌شود تا ستون عرض جدول را به هم نزند
        className: "max-w-[9rem]",
        render: (row) => (
          <span className="block truncate text-xs text-zinc-700 dark:text-white">
            {row.receiver_name ?? "—"}
          </span>
        ),
      },
      {
        key: "phone",
        header: "تلفن گیرنده",
        align: "center",
        className: "whitespace-nowrap",
        // همان گروه‌بندی فرم مشاهده اطلاعات کاربر (۴-۳-۴ موبایل، ارقام بومی)
        render: (row) =>
          row.receiver_phone ? (
            <span dir="ltr" className="num block text-xs text-zinc-600 dark:text-zinc-300">
              {formatMobileForDisplay(row.receiver_phone, locale)}
            </span>
          ) : (
            <span className="text-xs text-zinc-400 dark:text-zinc-500">—</span>
          ),
      },
      {
        key: "destination",
        header: "مقصد",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => <span className="text-xs">{row.shipping_city ?? "—"}</span>,
      },
      {
        key: "weight",
        header: unitHeader("وزن", "کیلوگرم"),
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="tabular-nums text-xs">
            {ensureDigitsForLocale(String(row.weight_kg ?? 0), locale)}
          </span>
        ),
      },
      {
        key: "cost",
        header: unitHeader("کرایه", "تومان"),
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="tabular-nums text-xs">
            {formatAmountDigits(row.shipping_cost ?? 0, locale)}
          </span>
        ),
      },
      {
        key: "status",
        header: "وضعیت",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <div className="flex flex-col items-center gap-0.5 text-[11px]">
            <span className="text-zinc-600 dark:text-zinc-300">
              {row.status === STATUS_READY ? "آماده ارسال" : (row.status_label ?? "—")}
            </span>
            <span className="text-zinc-400 dark:text-zinc-500">
              {row.created_at ? formatDate(row.created_at) : "—"}
            </span>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- toggle/toggleAll فقط از rows/selected می‌خوانند
    [rows, selected, selectedCount, selectAllFiltered, locale, formatDate]
  );

  return (
    <>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder="جستجو: کد مرسوله، شماره سفارش/بارکد، نام یا تلفن گیرنده"
          trailing={
            <>
              <SelectMenu
                ariaLabel="کلاس ارسال"
                value={shippingClass}
                onChange={changeClass}
                options={filterOptions.classOptions}
                className={FILTER_TRIGGER}
              />
              <SelectMenu
                ariaLabel="روش ارسال"
                value={methodType}
                onChange={changeFilter(setMethodType)}
                options={filterOptions.typeOptions}
                className={FILTER_TRIGGER}
              />
            </>
          }
          // اسکن داخل خود فیلد، سمت راست خط جداکنندهٔ فیلترها (کنار آن)
          endAction={<AdminBarcodeScanButton onScan={(value) => void handleScan(value)} />}
        />
      </div>

      {(shippingClass || methodType || isFetching) && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs">
          {shippingClass && (
            <span className="flex items-center gap-1 rounded-lg bg-orange-50 px-2 py-0.5 font-dana text-orange-700 dark:bg-orange-500/10 dark:text-orange-300">
              کلاس: {SHIPPING_CLASS_LABELS[shippingClass] ?? shippingClass}
              <button
                type="button"
                aria-label="حذف فیلتر کلاس ارسال"
                onClick={() => changeClass("")}
                className="cursor-pointer text-orange-500 hover:text-orange-700 dark:hover:text-orange-200"
              >
                ×
              </button>
            </span>
          )}
          {methodType && (
            <span className="flex items-center gap-1 rounded-lg bg-orange-50 px-2 py-0.5 font-dana text-orange-700 dark:bg-orange-500/10 dark:text-orange-300">
              روش: {METHOD_TYPE_LABELS[methodType] ?? methodType}
              <button
                type="button"
                aria-label="حذف فیلتر روش ارسال"
                onClick={() => changeFilter(setMethodType)("")}
                className="cursor-pointer text-orange-500 hover:text-orange-700 dark:hover:text-orange-200"
              >
                ×
              </button>
            </span>
          )}
          {(shippingClass || methodType) && (
            <button
              type="button"
              onClick={clearFilters}
              className={`${ADMIN_SECONDARY_ACTION_CLASS} !h-7 text-[11px]`}
            >
              پاک کردن فیلترها
            </button>
          )}
          {isFetching && (
            <span className="font-dana text-zinc-400 dark:text-zinc-500">در حال بهروزرسانی…</span>
          )}
        </div>
      )}

      {scannedCodes.length > 0 && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs">
          <span className="font-dana text-zinc-500 dark:text-zinc-400">اسکن‌شده:</span>
          {scannedCodes.map((code) => (
            <span
              key={code}
              className="num rounded-lg bg-orange-50 px-2 py-0.5 font-dana text-orange-700 dark:bg-orange-500/10 dark:text-orange-300"
              dir="ltr"
            >
              {code}
            </span>
          ))}
          <button
            type="button"
            onClick={resetSelection}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} !h-7 text-[11px]`}
          >
            پاک کردن
          </button>
        </div>
      )}

      <form onSubmit={openFieldsForm} className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
        {isLoading ? (
          <AdminLoadingState className="flex-1" />
        ) : isError ? (
          <div className="space-y-3">
            <p className="font-dana text-red-500">خطا در دریافت مرسوله‌های آماده.</p>
            <button type="button" onClick={() => void refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
              تلاش دوباره
            </button>
          </div>
        ) : (
          <AdminListWithScrollbarRail
            contentKey={`${search}-${shippingClass}-${methodType}-${page}-${rows.length}-${rows[0]?.shipment_id ?? 0}`}
            scrollableX
            snapOnMobile
          >
            <DataTable
              columns={columns}
              data={rows}
              dir="rtl"
              scrollable={false}
              stickyHeader
              keepHeaderWhenEmpty
              onRowClick={(row) => toggle(row.shipment_id)}
              emptyMessage={
                search.trim()
                  ? "مرسوله‌ای با این جستجو پیدا نشد."
                  : shippingClass || methodType
                    ? "مرسوله‌ای با این کلاس/روش ارسال نیست؛ فیلترها را پاک کنید."
                    : pipelineHint || "مرسوله‌ای برای ارسال نیست."
              }
              fillHeightWhenEmpty
              // پدینگ کم سلول ها تا همهٔ ستون ها (با ستون جداگانهٔ تلفن) جا شوند
              compact
              wrapperClassName="rounded-none border-0"
              tableClassName="admin-handover-table min-w-[52rem] lg:min-w-full"
            />
          </AdminListWithScrollbarRail>
        )}

        {!isLoading && !isError && lastPage > 1 && (
          <div className="flex shrink-0 items-center gap-3 text-sm font-dana">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => goToPage(page - 1)}
              className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
            >
              قبلی
            </button>
            <span className="text-zinc-500">
              صفحه {ensureDigitsForLocale(String(page), locale)} از{" "}
              {ensureDigitsForLocale(String(lastPage), locale)} —{" "}
              {ensureDigitsForLocale(String(total), locale)} مرسوله
            </span>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => goToPage(page + 1)}
              className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
            >
              بعدی
            </button>
          </div>
        )}

        {formError && !fieldsOpen && (
          <p className="shrink-0 text-xs font-dana text-red-500">{formError}</p>
        )}

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void packSelected()}
            disabled={pack.isPending || selectedCount === 0}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
          >
            {pack.isPending ? "در حال بسته‌بندی…" : "بسته‌بندی انتخاب‌شده‌ها"}
          </button>
          <button
            type="submit"
            disabled={handover.isPending}
            className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
          >
            {handover.isPending ? (
              <AdminLoadingState variant="dots" className="min-h-6" />
            ) : (
              "ثبت تحویل و ساخت سند"
            )}
          </button>
        </div>
      </form>

      {fieldsOpen && (
        <HandoverFieldsModal
          selectedCount={selectedCount}
          selectedWeight={selectedWeight}
          fields={fields}
          onField={setField}
          pending={handover.isPending}
          error={formError}
          skipped={skipped}
          onBack={closeFieldsForm}
          onSubmit={() => void confirmHandover()}
        />
      )}
    </>
  );
}

/* ─────────────────── مودال فیلدهای سند تحویل ─────────────────── */

function HandoverFieldsModal({
  selectedCount,
  selectedWeight,
  fields,
  onField,
  pending,
  error,
  skipped,
  onBack,
  onSubmit,
}: {
  selectedCount: number;
  selectedWeight: number;
  fields: HandoverFields;
  onField: (key: HandoverFieldKey, value: string) => void;
  pending: boolean;
  error: string;
  skipped: { shipment_id: number; reason: string }[];
  onBack: () => void;
  onSubmit: () => void;
}) {
  const { locale } = useLocale();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onBack();
    }
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onBack]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manifest-fields-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        aria-label="بستن"
        onClick={onBack}
      />
      <div
        dir="rtl"
        className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <div className="min-w-0">
            <h3
              id="manifest-fields-title"
              className="truncate font-dana-demibold text-sm text-zinc-700 dark:text-white"
            >
              ثبت تحویل و ساخت سند
            </h3>
            <p className="truncate text-xs font-dana text-gray-400">
              {ensureDigitsForLocale(String(selectedCount), locale)} مرسوله انتخاب شده — جمع وزن{" "}
              {ensureDigitsForLocale(String(Math.round(selectedWeight * 100) / 100), locale)} کیلوگرم
            </p>
          </div>
          <button type="button" onClick={onBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>بازگشت</span>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="dropdown-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>شرکت حمل (باربری/پست) *</span>
                <input
                  value={fields.carrier_name}
                  onChange={(e) => onField("carrier_name", e.target.value)}
                  placeholder="مثلاً باربری تهران"
                  className={FIELD}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>شماره بارنامه (مشترک بار)</span>
                <input
                  value={fields.tracking_number}
                  onChange={(e) => onField("tracking_number", normalizeTrackingNumber(e.target.value))}
                  dir="ltr"
                  maxLength={100}
                  className={`${FIELD} num`}
                  placeholder="اختیاری"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>نام راننده</span>
                <input
                  value={fields.driver_name}
                  onChange={(e) => onField("driver_name", e.target.value)}
                  className={FIELD}
                  placeholder="اختیاری"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>تلفن راننده</span>
                <input
                  value={phoneDisplayValue(fields.driver_phone, locale)}
                  onChange={(e) => {
                    // فقط رقم، با نمایش گروه‌بندی ۴-۳-۴ و caret ثابت (همان فرم کاربران)
                    const { digits } = applyGroupedPhoneDisplay(e.currentTarget, locale);
                    onField("driver_phone", digits.slice(0, 11));
                  }}
                  dir="ltr"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="tel"
                  className={`${FIELD} num ${locale === "fa" ? "text-center" : ""}`}
                  placeholder="0912 345 6789"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>طلب پیک برای هر مرسوله (تومان)</span>
                <input
                  value={fields.courier_fee_override}
                  onChange={(e) => onField("courier_fee_override", normalizeAmountDigits(e.target.value).slice(0, 12))}
                  inputMode="numeric"
                  className={`${FIELD} num`}
                  placeholder="خالی = محاسبه خودکار از کرایه"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>دلیل تغییر مبلغ</span>
                <input
                  value={fields.courier_fee_note}
                  onChange={(e) => onField("courier_fee_note", e.target.value)}
                  maxLength={255}
                  className={FIELD}
                  placeholder="اختیاری — فقط با مبلغ دستی"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>یادداشت سند</span>
              <input
                value={fields.note}
                onChange={(e) => onField("note", e.target.value)}
                className={FIELD}
                placeholder="اختیاری — مثلاً «بار سیمان، تخلیه با جرثقیل»"
              />
            </label>

            {error && <p className="text-xs font-dana text-red-500">{error}</p>}

            {skipped.length > 0 && (
              <ul className="space-y-1 rounded-xl bg-amber-50 p-2 text-xs leading-6 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                {skipped.map((item) => (
                  <li key={item.shipment_id}>
                    مرسوله #{ensureDigitsForLocale(String(item.shipment_id), locale)}: {item.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="shrink-0 space-y-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              با ثبت، وضعیت همهٔ مرسوله‌های انتخابی «خارج شده از انبار» می‌شود و پیامک ارسال برای مشتری می‌رود.
            </p>
            <button
              type="submit"
              disabled={pending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {pending ? (
                <AdminLoadingState variant="dots" className="min-h-6" />
              ) : (
                "ثبت تحویل و ساخت سند"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ───────────────────────── تب ۲: سندهای تحویل ───────────────────────── */

function ManifestsTab({
  openManifestId,
  onOpen,
}: {
  openManifestId: number | null;
  onOpen: (id: number, print?: boolean) => void;
}) {
  const { locale, formatDate } = useLocale();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useAdminManifests({ page, search });
  const rows = data?.data ?? [];
  const meta = data?.meta;
  const lastPage = meta?.last_page ?? 1;
  const total = meta?.total ?? rows.length;

  const columns: DataTableColumn<AdminManifest>[] = useMemo(
    () => [
      {
        key: "number",
        header: "شماره سند",
        align: "start",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="num text-xs font-dana-medium text-zinc-700 dark:text-white" dir="ltr">
            {row.number}
          </span>
        ),
      },
      {
        key: "carrier",
        header: "شرکت حمل",
        align: "start",
        className: "min-w-[8rem]",
        render: (row) => (
          <span className="text-xs text-zinc-700 dark:text-white">{row.carrier_name}</span>
        ),
      },
      {
        key: "tracking_number",
        header: "بارنامه",
        align: "center",
        className: "whitespace-nowrap max-lg:hidden",
        render: (row) => (
          <span className="num text-xs text-zinc-500 dark:text-zinc-400" dir="ltr">
            {row.tracking_number ?? "—"}
          </span>
        ),
      },
      {
        key: "driver",
        header: "راننده",
        align: "start",
        className: "min-w-[7rem] max-lg:hidden",
        render: (row) => <span className="text-xs">{row.driver_name ?? "—"}</span>,
      },
      {
        key: "driver_phone",
        header: "تلفن راننده",
        align: "center",
        className: "whitespace-nowrap max-lg:hidden",
        render: (row) => (
          <span className="num text-xs" dir="ltr">
            {row.driver_phone ? formatMobileForDisplay(row.driver_phone, locale) : "—"}
          </span>
        ),
      },
      {
        key: "count",
        header: "تعداد مرسوله",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="tabular-nums text-xs">
            {ensureDigitsForLocale(String(row.shipment_count), locale)}
          </span>
        ),
      },
      {
        key: "cost",
        header: unitHeader("جمع کرایه", "تومان"),
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="tabular-nums text-xs">
            {formatAmountDigits(row.total_cost, locale)}
          </span>
        ),
      },
      {
        key: "handed_over_at",
        header: "تاریخ تحویل",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="text-xs">
            {row.handed_over_at ? formatDate(row.handed_over_at) : "—"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "عملیات",
        align: "center",
        className: "w-[5rem] min-w-[5rem]",
        render: (row) => (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="مشاهده سند"
              title="مشاهده سند"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(row.id);
              }}
              className="flex cursor-pointer items-center justify-center text-zinc-500 transition hover:text-orange-500 dark:text-zinc-400"
            >
              <TaskViewIcon className="h-5 w-5 shrink-0" />
            </button>
            <button
              type="button"
              aria-label="پرینت سند"
              title="پرینت سند"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(row.id, true);
              }}
              className="flex cursor-pointer items-center justify-center text-zinc-500 transition hover:text-orange-500 dark:text-zinc-400"
            >
              <AdminPrintIcon className="h-5 w-5 shrink-0" />
            </button>
          </div>
        ),
      },
    ],
    [locale, formatDate, onOpen]
  );

  return (
    <>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder="جستجو: شماره سند، شرکت حمل یا شماره بارنامه"
        />
      </div>

      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : isError ? (
        <div className="space-y-3">
          <p className="font-dana text-red-500">خطا در دریافت سندهای تحویل.</p>
          {error instanceof Error && error.message && (
            <p className="font-dana text-xs text-zinc-500 dark:text-zinc-400">{error.message}</p>
          )}
          <button type="button" onClick={() => void refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
            تلاش دوباره
          </button>
        </div>
      ) : (
        <AdminListWithScrollbarRail
          contentKey={`${search}-${page}-${rows.length}-${openManifestId ?? 0}`}
          scrollableX
          snapOnMobile
        >
          <DataTable
            columns={columns}
            data={rows}
            dir="rtl"
            scrollable={false}
            stickyHeader
            keepHeaderWhenEmpty
            onRowClick={(row) => onOpen(row.id)}
            emptyMessage={
              search.trim() ? "سندی با این جستجو پیدا نشد." : "هنوز سند تحویلی ساخته نشده است."
            }
            fillHeightWhenEmpty
            // همان تنظیمات جدول تب ارسال: پدینگ فشرده + فاصله ۲۰px از رینگ بیرونی
            compact
            wrapperClassName="rounded-none border-0"
            tableClassName="admin-handover-table min-w-[52rem] lg:min-w-full"
          />
        </AdminListWithScrollbarRail>
      )}

      {!isLoading && !isError && lastPage > 1 && (
        <div className="flex shrink-0 items-center gap-3 text-sm font-dana">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
          >
            قبلی
          </button>
          <span className="text-zinc-500">
            صفحه {ensureDigitsForLocale(String(page), locale)} از{" "}
            {ensureDigitsForLocale(String(lastPage), locale)} —{" "}
            {ensureDigitsForLocale(String(total), locale)} سند
          </span>
          <button
            type="button"
            disabled={page >= lastPage}
            onClick={() => setPage((p) => p + 1)}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
          >
            بعدی
          </button>
        </div>
      )}
    </>
  );
}

/* ───────────────────────── برگهٔ چاپی سند ───────────────────────── */

function ManifestPrintModal({
  manifestId,
  autoPrint,
  onClose,
}: {
  manifestId: number;
  autoPrint?: boolean;
  onClose: () => void;
}) {
  const { locale, formatDateTime } = useLocale();
  const { data, isLoading, isError, error, refetch } = useAdminManifestDetail(manifestId);
  const manifest = data?.data;
  const printedRef = useRef(false);

  // «پرینت» از فهرست: بعد از آماده شدن سند، پنجرهٔ چاپ یک‌بار باز می‌شود
  // مودال روی صفحه دیده نمی‌شود (invisible) و بعد از پنجرهٔ چاپ خودش بسته می‌شود
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!autoPrint || !manifest || printedRef.current) return;
    printedRef.current = true;
    const timer = setTimeout(() => {
      window.print();
      onCloseRef.current();
    }, 350);
    return () => clearTimeout(timer);
  }, [autoPrint, manifest]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("manifest-printing");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("manifest-printing");
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className={`manifest-print-root fixed inset-0 z-[300] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] print:static print:bg-white print:p-0 ${autoPrint ? "invisible" : ""}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        dir="rtl"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 print:hidden dark:border-white/10">
          <h3 className="min-w-0 truncate font-dana-demibold text-sm text-zinc-700 dark:text-white">
            سند تحویل بار (مانیفست) {manifest?.number ?? ""}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!manifest}
              className={PRIMARY}
            >
              چاپ سند
            </button>
            <button type="button" onClick={onClose} className={ADMIN_SECONDARY_ACTION_CLASS}>
              بستن
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          {isLoading ? (
            <AdminLoadingState />
          ) : isError || !manifest ? (
            <div className="space-y-3">
              <p className="font-dana text-red-500">خطا در دریافت سند.</p>
              {error instanceof Error && error.message && (
                <p className="font-dana text-xs text-zinc-500 dark:text-zinc-400">{error.message}</p>
              )}
              <button type="button" onClick={() => void refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
                تلاش دوباره
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-zinc-800 dark:text-zinc-100">
              <div className="text-center">
                <h4 className="text-base font-morabba-medium">سند تحویل بار به شرکت حمل</h4>
                <p className="num mt-1 text-xs text-zinc-500 dark:text-zinc-400" dir="ltr">
                  {manifest.number}
                </p>
              </div>

              <div className="grid gap-2 text-xs sm:grid-cols-3">
                <InfoCell label="شرکت حمل" value={manifest.carrier_name} />
                <InfoCell label="شماره بارنامه" value={manifest.tracking_number ?? "—"} ltr />
                <InfoCell
                  label="تاریخ تحویل"
                  value={manifest.handed_over_at ? formatDateTime(manifest.handed_over_at) : "—"}
                />
                <InfoCell label="راننده" value={manifest.driver_name ?? "—"} />
                <InfoCell label="تلفن راننده" value={manifest.driver_phone ?? "—"} ltr />
                <InfoCell label="ثبت‌کننده" value={manifest.creator_name ?? "—"} />
              </div>

              {manifest.note && (
                <p className="rounded-xl bg-gray-50 p-2 text-xs leading-6 text-zinc-600 dark:bg-white/5 dark:text-zinc-300">
                  یادداشت: {manifest.note}
                </p>
              )}

              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-white/10">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-white/5">
                    <tr>
                      <th className="px-2 py-2 text-right">#</th>
                      <th className="px-2 py-2 text-right">کد مرسوله</th>
                      <th className="px-2 py-2 text-right">سفارش</th>
                      <th className="px-2 py-2 text-right">گیرنده</th>
                      <th className="px-2 py-2 text-right">مقصد</th>
                      <th className="px-2 py-2 text-center">وزن (kg)</th>
                      <th className="px-2 py-2 text-center">کرایه (تومان)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {manifest.shipments.map((shipment, index) => (
                      <tr key={shipment.shipment_id} className="border-t border-gray-100 dark:border-white/10">
                        <td className="num px-2 py-2">
                          {ensureDigitsForLocale(String(index + 1), locale)}
                        </td>
                        <td className="num px-2 py-2" dir="ltr">
                          {shipment.tracking_code ?? `#${shipment.shipment_id}`}
                        </td>
                        <td className="num px-2 py-2">{shipment.order_number ?? "—"}</td>
                        <td className="px-2 py-2">
                          {shipment.receiver_name ?? "—"}
                          {shipment.receiver_phone && (
                            <span className="num block text-[10px] text-zinc-500 dark:text-zinc-400" dir="ltr">
                              {shipment.receiver_phone}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2">{shipment.shipping_city ?? "—"}</td>
                        <td className="num px-2 py-2 text-center">
                          {ensureDigitsForLocale(String(shipment.weight_kg), locale)}
                        </td>
                        <td className="num px-2 py-2 text-center">
                          {formatAmountDigits(shipment.cost, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 font-dana-medium dark:bg-white/5">
                    <tr className="border-t border-gray-200 dark:border-white/10">
                      <td className="px-2 py-2 text-center" colSpan={5}>
                        جمع ({ensureDigitsForLocale(String(manifest.shipment_count), locale)} مرسوله)
                      </td>
                      <td className="num px-2 py-2 text-center">
                        {ensureDigitsForLocale(String(manifest.total_weight_kg), locale)}
                      </td>
                      <td className="num px-2 py-2 text-center">
                        {formatAmountDigits(manifest.total_cost, locale)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="grid gap-3 pt-6 text-xs sm:grid-cols-2">
                <div className="border-t border-dashed border-gray-300 pt-2 text-center text-zinc-500 dark:border-white/20 dark:text-zinc-400">
                  امضا و مهر تحویل‌دهنده (انبار)
                </div>
                <div className="border-t border-dashed border-gray-300 pt-2 text-center text-zinc-500 dark:border-white/20 dark:text-zinc-400">
                  امضا و مهر تحویل‌گیرنده (شرکت حمل)
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCell({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/5">
      <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">{label}</span>
      <span
        className={`block text-xs text-zinc-800 dark:text-zinc-100 ${ltr ? "num" : ""}`}
        dir={ltr ? "ltr" : undefined}
      >
        {value}
      </span>
    </div>
  );
}

/* ─────────────────── تب طلب پیک‌ها ─────────────────── */

const EARNING_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "در انتظار تحویل", className: "bg-warning/10 text-warning" },
  released: { label: "آزاد شده", className: "bg-success/10 text-success" },
  reversed: { label: "برگشتی", className: "bg-danger/10 text-danger" },
  reversal: { label: "برداشت برگشت", className: "bg-surface-muted text-ink-muted" },
};

/**
 * گزارش طلب پیک/راننده‌ها: جمع هر نفر (ثبت‌شده، در انتظار تحویل، برگشتی، خالص)
 * و با کلیک روی ردیف، صورت طلب ریز همان نفر.
 */
function CouriersTab() {
  const { locale, formatDate } = useLocale();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useAdminCouriers(search);
  const rows = useMemo(
    () => (data?.data ?? []).map((row) => ({ ...row, id: row.user_id })),
    [data]
  );
  const detail = useAdminCourierEarnings(selectedId);
  const selected = rows.find((row) => row.user_id === selectedId) ?? null;

  const columns: DataTableColumn<AdminCourierRow & { id: number }>[] = useMemo(
    () => [
      {
        key: "name",
        header: "پیک / راننده",
        align: "start",
        className: "min-w-[8rem]",
        render: (row) => (
          <span className="text-xs font-dana-medium text-zinc-700 dark:text-white">
            {row.name ?? "بدون نام"}
          </span>
        ),
      },
      {
        key: "phone",
        header: "موبایل",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => (
          <span className="num text-xs text-zinc-500 dark:text-zinc-400" dir="ltr">
            {row.phone ? formatMobileForDisplay(row.phone, locale) : "—"}
          </span>
        ),
      },
      {
        key: "shipments",
        header: "مرسوله",
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => <span className="tabular-nums text-xs">{ensureDigitsForLocale(String(row.shipments), locale)}</span>,
      },
      {
        key: "credited",
        header: unitHeader("ثبت شده", "تومان"),
        align: "center",
        className: "whitespace-nowrap max-lg:hidden",
        render: (row) => <span className="tabular-nums text-xs">{formatAmountDigits(row.credited_total, locale)}</span>,
      },
      {
        key: "pending",
        header: unitHeader("در انتظار", "تومان"),
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => <span className="tabular-nums text-xs text-warning">{formatAmountDigits(row.pending_total, locale)}</span>,
      },
      {
        key: "reversed",
        header: unitHeader("برگشتی", "تومان"),
        align: "center",
        className: "whitespace-nowrap max-lg:hidden",
        render: (row) => <span className="tabular-nums text-xs text-danger">{formatAmountDigits(row.reversed_total, locale)}</span>,
      },
      {
        key: "earned",
        header: unitHeader("خالص", "تومان"),
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => <span className="tabular-nums text-xs font-dana-medium text-success">{formatAmountDigits(row.earned_total, locale)}</span>,
      },
      {
        key: "withdrawable",
        header: unitHeader("قابل برداشت", "تومان"),
        align: "center",
        className: "whitespace-nowrap",
        render: (row) => <span className="tabular-nums text-xs">{formatAmountDigits(row.withdrawable_balance, locale)}</span>,
      },
    ],
    [locale]
  );

  return (
    <>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder="جستجو: نام یا شماره پیک"
        />
      </div>

      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : isError ? (
        <div className="space-y-3">
          <p className="font-dana text-red-500">خطا در دریافت طلب پیک‌ها.</p>
          <button type="button" onClick={() => void refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
            تلاش دوباره
          </button>
        </div>
      ) : (
        <AdminListWithScrollbarRail
          contentKey={`${search}-${rows.length}-${selectedId ?? 0}`}
          scrollableX
          snapOnMobile
        >
          <DataTable
            columns={columns}
            data={rows}
            dir="rtl"
            scrollable={false}
            stickyHeader
            keepHeaderWhenEmpty
            onRowClick={(row) => setSelectedId((prev) => (prev === row.user_id ? null : row.user_id))}
            emptyMessage={search.trim() ? "پیکی با این جستجو پیدا نشد." : "هنوز پیکی ثبت نشده است."}
            fillHeightWhenEmpty
            compact
            wrapperClassName="rounded-none border-0"
            tableClassName="admin-handover-table min-w-[52rem] lg:min-w-full"
          />
        </AdminListWithScrollbarRail>
      )}

      {selected && (
        <div className="shrink-0 rounded-2xl border border-gray-100 bg-white p-4 dark:border-white/10 dark:bg-zinc-800">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-dana-medium text-zinc-700 dark:text-white">
              صورت طلب {selected.name ?? selected.phone}
            </p>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="cursor-pointer text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
            >
              بستن
            </button>
          </div>

          {detail.isLoading ? (
            <AdminLoadingState variant="dots" className="min-h-10" />
          ) : detail.data?.data.earnings?.length ? (
            <ul className="dropdown-scroll max-h-64 divide-y divide-gray-100 overflow-y-auto dark:divide-white/10">
              {detail.data.data.earnings.map((row) => {
                const status = EARNING_STATUS[row.status] ?? {
                  label: row.status,
                  className: "bg-surface-muted text-ink-muted",
                };
                return (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="text-zinc-700 dark:text-zinc-200">{row.description ?? "—"}</p>
                      <p className="num mt-0.5 text-[11px] text-zinc-400">
                        {row.manifest_number ? `سند ${row.manifest_number}` : "—"}
                        {row.created_at ? ` · ${formatDate(row.created_at)}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`tabular-nums font-dana-medium ${row.type === "debit" ? "text-danger" : "text-zinc-700 dark:text-white"}`}>
                        {formatAmountDigits(row.amount, locale)}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${status.className}`}>
                        {status.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-zinc-400">طلبی برای این پیک ثبت نشده است.</p>
          )}
        </div>
      )}
    </>
  );
}
