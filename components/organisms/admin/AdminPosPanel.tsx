"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { Button } from "@/components/atoms/Button";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { clearPosDiscountPercent, switchPosDiscountType } from "@/lib/pos-discount";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { AdminPosTerminalSettings } from "@/components/molecules/admin/AdminPosTerminalSettings";
import { PosInvoicePrint } from "@/components/organisms/admin/PosInvoicePrint";
import { AdminUserCreatePanel } from "@/components/organisms/admin/AdminUserCreatePanel";
import {
  fetchAdminUserProfile,
  type AdminUserProfile,
} from "@/hooks/queries/use-admin-users";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import {
  formatAmountInputValue,
  formatAmountDigits,
  formatIntegerDigits,
  normalizeAmountDigits,
  toPersianDigits,
} from "@/lib/i18n/format";
import {
  fetchPosProduct,
  fetchPosProducts,
  findPosCustomerByPhone,
  usePosCustomerSearch,
  usePosProductSearch,
  useCreatePosSale,
  useUpdatePosSale,
  usePosOrders,
  usePosProformas,
  type PosProformaRow,
  usePosOrder,
  usePosTaxRate,
  type PosCustomerSearchResult,
  usePosOrderRevisions,
} from "@/hooks/queries/use-pos";
import { useCreateProforma, fetchProformaDetail } from "@/hooks/queries/use-admin-finance";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminPosProductInfoModal } from "@/components/organisms/admin/AdminPosProductInfoModal";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { numberToPersianWords } from "@/lib/persian-words";
import { loadPosTerminalConfig, sendToTerminal } from "@/lib/pos-terminal";
import type {
  PosCartItem,
  PosCreateSalePayload,
  PosOrder,
  PosOrderRevision,
  PosOrderRevisionSnapshot,
  PosPaymentMethod,
  PosSearchProduct,
} from "@/types/pos";
import { queryKeys } from "@/lib/query/keys";

/**
 * روش‌های پرداخت قابل انتخاب در صندوق فروش
 */
const PAYMENT_METHODS: { value: PosPaymentMethod; labelKey: string }[] = [
  { value: "cash", labelKey: "admin.posMethodCash" },
  { value: "pos", labelKey: "admin.posMethodPos" },
  { value: "card_to_card", labelKey: "admin.posMethodCardToCard" },
  { value: "wallet", labelKey: "admin.posMethodWallet" },
];

interface PaymentRow {
  method: PosPaymentMethod;
  amount: number;
  reference: string;
}

/** ردیف لیست «فاکتورهای امروز» — فاکتور حضوری یا پیش‌فاکتور (تشخیص با kind) */
type TodayInvoiceRow = (PosOrder & { kind?: undefined }) | PosProformaRow;

/** کلید پیش‌نویس فرم POS در localStorage — خروج از صفحه و بازگشت، داده‌ها را نگه می‌دارد */
const POS_DRAFT_KEY = "shahre_sk_pos_draft";

interface PosDraft {
  cart: PosCartItem[];
  customer: { name: string; phone: string; nationalCode: string };
  walkInCustomer: boolean;
  selectedCustomerId: number | null;
  paymentRows: PaymentRow[];
  saleType: "cash" | "credit";
  invoiceMode: "normal" | "official" | "proforma";
  paymentAmountEdited: boolean;
  /** پیش‌فاکتور مبدأ — بعد از ثبت سفارش، تبدیل‌شده علامت می‌خورد */
  sourceProformaId?: number | null;
}

/** پیش‌نویس فقط وقتی معنا دارد که چیزی وارد شده باشد (سبد یا مشخصات مشتری) */
function loadPosDraft(): PosDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(POS_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as PosDraft | null;
    if (!d || typeof d !== "object") return null;
    const hasCart = Array.isArray(d.cart) && d.cart.length > 0;
    const hasCustomer =
      !!d.customer &&
      ((d.customer.phone ?? "").trim() !== "" ||
        (d.customer.nationalCode ?? "").trim() !== "");
    if (!hasCart && !hasCustomer) return null;
    return d;
  } catch {
    return null;
  }
}

/**
 * شناسهٔ یکتا برای هر ثبت اضافه‌پرداخت — تلاش دوبارهٔ همان کلیک با کلید جدید می‌آید و
 * دوبار واریز کیف پول ممکن نمی‌شود (بک‌اند اضافه‌پرداخت را هم رد می‌کند).
 * در سطح ماژول است تا فراخوانی impure در بدنهٔ رندر کامپوننت رخ ندهد.
 */
function generatePayoutReference(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * پنل فروش حضوری (POS) — جستجوی محصول، سبد خرید، ثبت فاکتور و چاپ
 */
export function AdminPosPanel() {
  const { t, locale } = useLocale();
  const { formatMoney, formatMoneyNoUnit, unitLabel } = useCurrency();

  // ── state ──
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeProductIndex, setActiveProductIndex] = useState(-1);
  const [cart, setCart] = useState<PosCartItem[]>([]);
  // ورود دستی تعداد: پیش‌نویس تایپ هر ردیف — حین تایپ فیلد همان چیزی را نشان می‌دهد که کاربر می‌نویسد
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  // پیش‌نویس نمایش فیلدهای مبلغ‌دار (قیمت/تخفیف/پرداخت) — حین فوکوس value از پیش‌نویس می‌آید تا
  // React مقدار DOM را بازنویسی نکند (پرش caret)؛ blur پیش‌نویس را پاک و فرمت نهایی را می‌گذارد
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});
  const setAmountDraft = (key: string, value: string | undefined) => {
    setAmountDrafts((prev) => {
      if (value === undefined) {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      if (prev[key] === value) return prev;
      return { ...prev, [key]: value };
    });
  };
  // مودال اطلاعات محصول (کلیک روی نام محصول در سبد) — تنوع ردیف کلیک‌شده هایلایت می‌شود
  const [infoProductState, setInfoProductState] = useState<{
    product: PosSearchProduct;
    variationId: number;
  } | null>(null);
  const infoProduct = infoProductState?.product ?? null;
  /** کش محصولات دیده‌شده در جستجو — برای باز کردن مودال بدون درخواست مجدد */
  const productsCacheRef = useRef(new Map<number, PosSearchProduct>());
  const [saleType, setSaleType] = useState<"cash" | "credit">("cash");
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([
    { method: "pos", amount: 0, reference: "" },
  ]);
  const [paymentAmountEdited, setPaymentAmountEdited] = useState(false);
  const [autoRemainderPaymentIndex, setAutoRemainderPaymentIndex] = useState<number | null>(null);
  const [customer, setCustomer] = useState(() => ({
    name: "",
    phone: "",
    nationalCode: "",
  }));
  const [walkInCustomer, setWalkInCustomer] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedCustomerResult, setSelectedCustomerResult] =
    useState<PosCustomerSearchResult | null>(null);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(true);
  const [activeCustomerIndex, setActiveCustomerIndex] = useState(-1);
  const [showCreateCustomer, setShowCreateCustomer] = useState(false);
  const [editingCustomerProfile, setEditingCustomerProfile] = useState(false);
  const [editingCustomerProfileUser, setEditingCustomerProfileUser] =
    useState<AdminUserProfile | null>(null);
  const [loadingCustomerProfile, setLoadingCustomerProfile] = useState(false);
  /** نوع فاکتور POS — عادی / رسمی / پیش‌فاکتور (پیش‌فاکتور فقط سند است، فروش ثبت نمی‌شود) */
  const [invoiceMode, setInvoiceMode] = useState<
    "normal" | "official" | "proforma"
  >("official");
  const issueInvoice = invoiceMode === "official";
  const isProforma = invoiceMode === "proforma";
  const [lastOrder, setLastOrder] = useState<PosOrder | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successWasEdit, setSuccessWasEdit] = useState(false);
  const [paidBeforeEdit, setPaidBeforeEdit] = useState<number | null>(null);
  const [printOrder, setPrintOrder] = useState<PosOrder | null>(null);
  const [showInvoicesForm, setShowInvoicesForm] = useState(false);
  const [revisionOrder, setRevisionOrder] = useState<PosOrder | null>(null);
  /** مودال ثبت موبایل — کد ملی/نوع فروش/پرداخت‌ها در موبایل داخل این مودال‌اند */
  const [showMobileSubmitModal, setShowMobileSubmitModal] = useState(false);
  const [invoicesSearch, setInvoicesSearch] = useState("");
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [editReason, setEditReason] = useState("");
  const [editReasonSuggestionsOpen, setEditReasonSuggestionsOpen] = useState(false);
  const [paymentMethodDropdownIndex, setPaymentMethodDropdownIndex] = useState<number | null>(null);
  const {
    data: orderRevisions = [],
    isLoading: isLoadingRevisions,
    error: revisionsError,
  } = usePosOrderRevisions(revisionOrder?.id ?? null);
  const [cashRemainderAmount, setCashRemainderAmount] = useState<number | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchResultsRef = useRef<HTMLDivElement>(null);
  const searchResultsViewportRef = useRef<HTMLDivElement>(null);
  const paymentSummaryRef = useRef<HTMLDivElement>(null);
  const cartSectionRef = useRef<HTMLDivElement>(null);
  const [searchResultsHeight, setSearchResultsHeight] = useState<number | null>(null);
  const seededEditingIdRef = useRef<number | null>(null);
  const suppressCustomerDropdownOnFocusRef = useRef(false);
  const successModalOpenRef = useRef(false);
  const successModalRef = useRef<HTMLDivElement>(null);
  /** شناسهٔ یکتای هر عملیات «پرداخت به مشتری» — برای idempotency کیف پول */
  const payoutReferenceRef = useRef<string | null>(null);
  const focusCustomerNameInput = useCallback((keepDropdownClosed = false) => {
    if (successModalOpenRef.current) return;
    const input = document.getElementById("pos-customer-name-input");
    if (!(input instanceof HTMLInputElement)) return;
    if (keepDropdownClosed) {
      setCustomerSearchOpen(false);
      if (document.activeElement !== input) {
        suppressCustomerDropdownOnFocusRef.current = true;
      }
    }
    input.focus();
    if (locale === "fa" && input.value.length === 0) {
      input.setSelectionRange(0, 0);
    }
  }, [locale]);
  const queryClient = useQueryClient();

  useLayoutEffect(() => {
    if (showSuccessModal) {
      successModalRef.current?.focus({ preventScroll: true });
    }
  }, [showSuccessModal]);

  // ── پیش‌نویس فرم: خروج از صفحه و بازگشت، داده‌ها را نگه می‌دارد ──
  // بازیابی فقط یک بار بعد از اولین mount کلاینت؛ ثبت موفق یا ریست فرم، پیش‌نویس را خالی می‌کند.
  const [draftRestored, setDraftRestored] = useState(false);
  const draftRestoreAttemptedRef = useRef(false);
  /** پیش‌فاکتور مبدأ — با ثبت سفارش عادی/رسمی، در بک‌اند تبدیل‌شده علامت می‌خورد */
  const [sourceProformaId, setSourceProformaId] = useState<number | null>(null);
  /* eslint-disable react-hooks/set-state-in-effect -- بازیابی پیش‌نویس از localStorage فقط پس از mount ممکن است؛ خواندن حین رندر با SSR/hydration ناسازگار است */
  useEffect(() => {
    if (draftRestoreAttemptedRef.current) return;
    draftRestoreAttemptedRef.current = true;
    const draft = loadPosDraft();
    if (draft) {
      if (Array.isArray(draft.cart) && draft.cart.length > 0) setCart(draft.cart);
      if (draft.customer) {
        // نام «مشتری گذری» هرگز به فیلد نام برنمی‌گردد — فیلد باید خالی و آمادهٔ تایپ باشد
        const draftName = draft.customer.name ?? "";
        const draftIsGuest =
          !draftName.trim() || draftName.trim() === t("admin.posGuestCustomer");
        setCustomer({
          name: draftIsGuest ? "" : draftName,
          phone: draft.customer.phone ?? "",
          nationalCode: draft.customer.nationalCode ?? "",
        });
        if (draftIsGuest && !draft.customer.phone?.trim()) {
          setWalkInCustomer(false);
        }
      }
      if (typeof draft.walkInCustomer === "boolean") setWalkInCustomer(draft.walkInCustomer);
      if (typeof draft.selectedCustomerId === "number") setSelectedCustomerId(draft.selectedCustomerId);
      if (typeof draft.sourceProformaId === "number") setSourceProformaId(draft.sourceProformaId);
      if (Array.isArray(draft.paymentRows) && draft.paymentRows.length > 0) {
        setPaymentRows(draft.paymentRows);
        if (typeof draft.paymentAmountEdited === "boolean") setPaymentAmountEdited(draft.paymentAmountEdited);
      }
      if (draft.saleType === "cash" || draft.saleType === "credit") setSaleType(draft.saleType);
      if (
        draft.invoiceMode === "normal" ||
        draft.invoiceMode === "official" ||
        draft.invoiceMode === "proforma"
      ) {
        setInvoiceMode(draft.invoiceMode);
      }
    }
    setCustomerSearchOpen(false);
    setTimeout(() => {
      if (draft) searchInputRef.current?.focus();
      else focusCustomerNameInput(true);
    }, 0);
    setDraftRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // ── باز کردن پیش‌فاکتور از فاکتورهای صادر شده — /admin/pos?proforma={id} ──
  // اقلام با قیمت همان پیش‌فاکتور و مشتری/نوع فاکتور آمادهٔ ویرایش seed می‌شود
  const searchParams = useSearchParams();
  const router = useRouter();
  const proformaParam = searchParams.get("proforma");
  const proformaSeededRef = useRef<number | null>(null);
  useEffect(() => {
    if (!proformaParam) return;
    const id = Number(proformaParam);
    if (!Number.isFinite(id) || id <= 0 || proformaSeededRef.current === id)
      return;
    proformaSeededRef.current = id;
    let cancelled = false;
    (async () => {
      try {
        const proforma = await fetchProformaDetail(id);
        if (cancelled || !proforma) return;
        setSourceProformaId(id);
        setCart(
          proforma.items.map((it) => {
            // بروزرسانی قیمت از دیتابیس — قانون تبدیل (به ترتیب اولویت):
            // ۱) در فروش ویژهٔ فعال امروز → قیمت فروش ویژه و حذف تخفیف دستیِ پیش‌فاکتور
            //    (وگرنه تخفیف دوبار اعمال می‌شد)
            // ۲) حراجِ وریشن (sale_price) → قیمت خود پیش‌فاکتور، مگر قیمت امروز ارزون‌تر باشد
            // ۳) بدون هیچ تخفیف فعال → قیمت فعلی حتی اگر گران‌تر از پیش‌فاکتور باشد
            // وریشن حذف‌شده → fallback به قیمت خود پیش‌فاکتور.
            const currentPrice = it.current_unit_price ?? it.unit_price;
            const inFlashSale = it.flash_sale_active === true;
            const unitPrice = inFlashSale
              ? currentPrice
              : it.sale_active
                ? Math.min(it.unit_price, currentPrice)
                : currentPrice;
            const discount = inFlashSale ? 0 : (it.discount_amount ?? 0);
            return {
              variationId: it.product_variation_id,
              productId: it.product_id,
              name: it.product_name,
              variationName: it.variation_name ?? "",
              unitLabel: null,
              price: unitPrice,
              creditPrice: null,
              maxQty: Math.max(it.variation?.quantity ?? 0, it.quantity),
              isCreditSale: false,
              qty: it.quantity,
              discount,
              discountType: "amount" as const,
              unitPrice,
            };
          })
        );
        // تبدیل به فاکتور: نوع پیش‌فرض رسمی — گذری خاموش و انتظار برای نام مشتری.
        // اگر پیش‌فاکتور خریدار داشت، فرم با اطلاعات او پیش‌پر می‌شود؛
        // برچسب «مشتری گذری» هرگز در فیلد نام درج نمی‌شود — فیلد خالی می‌ماند.
        setWalkInCustomer(false);
        setSelectedCustomerId(null);
        setSelectedCustomerResult(null);
        setActiveCustomerIndex(-1);
        setInvoiceMode("official");
        const proformaBuyerName = (proforma.buyer_name ?? "").trim();
        const buyerIsGuest =
          !proformaBuyerName || proformaBuyerName === t("admin.posGuestCustomer");
        setCustomer({
          name: buyerIsGuest ? "" : proformaBuyerName,
          phone: proforma.buyer_phone ?? "",
          nationalCode: proforma.buyer_national_code ?? "",
        });
        setTimeout(() => focusCustomerNameInput(), 0);
        toast.success(t("admin.posProformaLoaded"));
        // پاک‌سازی پارامتر — رفرش صفحه نباید دوباره پیش‌فاکتور را بریزد
        router.replace("/admin/pos", { scroll: false });
      } catch {
        if (!cancelled) toast.error(t("admin.posProformaLoadFailed"));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- focusCustomerNameInput فقط به refs تکیه دارد؛ افزودنش به deps افکت را با هر رندر دوباره اجرا می‌کند
  }, [proformaParam, router, t]);

  // مودال ثبت موبایل — بستن با Escape
  useEffect(() => {
    if (!showMobileSubmitModal) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowMobileSubmitModal(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [showMobileSubmitModal]);

  // ── ذخیرهٔ لحظه‌ای پیش‌نویس — هر تغییر فرم همان لحظه ماندگار می‌شود ──
  useEffect(() => {
    if (!draftRestored) return;
    // در حالت ویرایش فاکتور، فرم از خود سفارش seed می‌شود؛ پیش‌نویس بازنویسی نمی‌شود
    if (editingOrderId !== null) return;
    const draft: PosDraft = {
      cart,
      customer,
      walkInCustomer,
      selectedCustomerId,
      paymentRows,
      saleType,
      invoiceMode,
      paymentAmountEdited,
      sourceProformaId,
    };
    try {
      window.localStorage.setItem(POS_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* localStorage پر یا غیرفعال — بی‌صدا رد می‌شود */
    }
  }, [
    draftRestored,
    editingOrderId,
    cart,
    customer,
    walkInCustomer,
    selectedCustomerId,
    paymentRows,
    saleType,
    invoiceMode,
    paymentAmountEdited,
    sourceProformaId,
  ]);

  // تشخیص عرض viewport برای متن کوتاه placeholder در موبایل
  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobileViewport(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // ── queries ──
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 80);
    return () => window.clearTimeout(timer);
  }, [search]);

  const searchDebouncing = search.trim() !== debouncedSearch;
  const { data: searchResults = [], isFetching: searching } =
    usePosProductSearch(debouncedSearch);
  const displayedSearchResults = useMemo(() => {
    if (!search.trim()) return [];
    if (!searching && !searchDebouncing) return searchResults;
    const normalizedQuery = search.trim().toLowerCase();
    return searchResults.filter((product) =>
      [product.name, product.barcode, ...product.variations.map((v) => v.sku)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedQuery))
    );
  }, [search, searchDebouncing, searchResults, searching]);

  // هر محصولی که در جستجو دیده شد کش می‌شود تا مودال اطلاعات بدون درخواست باز شود
  useEffect(() => {
    for (const product of searchResults) {
      productsCacheRef.current.set(product.id, product);
    }
  }, [searchResults]);

  /** کلیک روی نام محصول در سبد — مودال اطلاعات محصول (تصویر، تنوع‌ها، موجودی، قیمت‌ها) */
  const openProductInfo = async (item: PosCartItem) => {
    const cached = productsCacheRef.current.get(item.productId);
    if (cached) {
      setInfoProductState({ product: cached, variationId: item.variationId });
      return;
    }
    // سبد از پیش‌نویس localStorage برگشته یا با اسکن اضافه شده — کش خالی است؛
    // با شناسه محصول از endpoint جزئیات واکشی می‌شود (نه جستجوی نام)
    try {
      const product = await fetchPosProduct(item.productId);
      if (product) {
        productsCacheRef.current.set(product.id, product);
        setInfoProductState({ product, variationId: item.variationId });
      } else {
        toast.error(t("admin.posNoResults"));
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("admin.posNoResults")
      );
    }
  };
  // ── debounce سرچ مشتری ──
  // بدون debounce، هر حرف یک درخواست جدا می‌فرستاد؛ چون هر درخواست از ایران
  // تا سرور و دیتابیس صدها میلی‌ثانیه است، تایپ‌کردن کند می‌شد.
  const [debouncedCustomerQuery, setDebouncedCustomerQuery] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedCustomerQuery(customer.name.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [customer.name]);

  const {
    data: customerSearchResults = [],
    isFetching: searchingCustomers,
  } = usePosCustomerSearch(
    debouncedCustomerQuery,
    customerSearchOpen && !walkInCustomer
  );
  const displayedCustomerResults = useMemo(() => {
    if (walkInCustomer) return [];
    const query = customer.name
      .trim()
      .toLocaleLowerCase()
      .replace(/ي/g, "ی")
      .replace(/ك/g, "ک");
    const results =
      selectedCustomerId !== null &&
      selectedCustomerResult?.id === selectedCustomerId &&
      !customerSearchResults.some(
        (candidate) => candidate.id === selectedCustomerId
      )
        ? [...customerSearchResults, selectedCustomerResult]
        : customerSearchResults;
    return results.filter((candidate) =>
      [candidate.name, candidate.mobile, candidate.email]
        .filter(Boolean)
        .some((value) =>
          value
            .toLocaleLowerCase()
            .replace(/ي/g, "ی")
            .replace(/ك/g, "ک")
            .includes(query)
        )
    );
  }, [
    customer.name,
    customerSearchResults,
    selectedCustomerId,
    selectedCustomerResult,
    walkInCustomer,
  ]);
  // تاریخ امروز به وقت تهران — بک‌اند created_at را با timezone Asia/Tehran ذخیره می‌کند
  // و whereDate روی همان تاریخ اعمال می‌شود؛ پس فیلتر «فاکتورهای امروز» باید همین
  // تاریخ باشد وگرنه فاکتورهای روزهای دیگر هم در مودال نمایش داده می‌شوند.
  const todayTehran = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date());
  const { data: posOrdersData } = usePosOrders({
    per_page: 10,
    from_date: todayTehran,
    to_date: todayTehran,
  });
  const recentOrders = useMemo(() => posOrdersData?.data ?? [], [posOrdersData]);

  // پیش‌فاکتورهای امروز — سند هستند نه سفارش؛ در همان مودال با بج «پیش‌فاکتور» نمایش داده می‌شوند
  const { data: proformaRows } = usePosProformas(todayTehran, todayTehran);
  const todayInvoices = useMemo<TodayInvoiceRow[]>(() => {
    const rows: TodayInvoiceRow[] = [
      ...recentOrders,
      ...(proformaRows ?? []),
    ];
    return rows.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [recentOrders, proformaRows]);

  // ── فیلتر فاکتورها در مودال (شماره فاکتور / بارکد / نام مشتری / شماره موبایل) ──
  const filteredInvoices = useMemo(() => {
    const query = invoicesSearch.trim().toLocaleLowerCase();
    const normalizedPhoneQuery = normalizeAmountDigits(invoicesSearch).replace(/\D/g, "");
    if (!query) return todayInvoices;
    return todayInvoices.filter((order) => {
      const name =
        order.kind === "proforma" ? order.buyer_name : order.sold_to?.name;
      const textFields = [order.order_number, name]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase().includes(query));
      const phone =
        order.kind === "proforma"
          ? ""
          : normalizeAmountDigits(order.sold_to?.phone ?? "").replace(/\D/g, "");
      return textFields || (normalizedPhoneQuery.length > 0 && phone.includes(normalizedPhoneQuery));
    });
  }, [invoicesSearch, todayInvoices]);

  // ── شروع ویرایش یک فاکتور — در فرم فروش حضوری باز می‌شود ──
  const startEditInvoice = (order: PosOrder) => {
    if (order.status === "canceled" || order.status === "refunded") {
      toast.error(t("admin.posEditFailedMessage"));
      return;
    }
    setEditingOrderId(order.id);
    setEditReason("");
    seededEditingIdRef.current = null; // اجازهٔ seed مجدد
    setShowInvoicesForm(false);
  };

  // ── تشخیص «مشتری وجود ندارد» برای باز کردن فرم ایجاد مشتری ──
  // نام معتبر (غیرِ «مشتری گذری») وارد شده، مشتری انتخاب نشده، جستجو تمام شده
  // و نتیجه‌ای برنگشته → فرم ایجاد مشتری پیشنهاد می‌شود.
  const guestCustomerLabel = t("admin.posGuestCustomer");
  const normalizeCustomerSearchText = (value: string) =>
    value.trim().toLocaleLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک");
  const customerSearchQueryIsCurrent =
    normalizeCustomerSearchText(debouncedCustomerQuery) ===
    normalizeCustomerSearchText(customer.name);
  const customerLookupMissing =
    !walkInCustomer &&
    selectedCustomerId === null &&
    customerSearchQueryIsCurrent &&
    !searchingCustomers &&
    customer.name.trim().length >= 2 &&
    customer.name.trim() !== guestCustomerLabel &&
    displayedCustomerResults.length === 0;
  // ── ساختار گزینه‌های dropdown مشتری ──
  // مشتری گذری فقط در عادی/پیش‌فاکتور است؛ نتیجه‌ها و ردیف ایجاد مشتری بعد از آن می‌آیند.
  const showCustomerResultsSection =
    !walkInCustomer;
  const customerCreateVisible =
    showCustomerResultsSection &&
    customerLookupMissing &&
    displayedCustomerResults.length === 0;
  const hasWalkInOption = !issueInvoice;
  const customerResultOffset = hasWalkInOption ? 1 : 0;
  const customerResultCount = showCustomerResultsSection
    ? displayedCustomerResults.length
    : 0;
  // تعداد گزینه‌های انتخاب‌پذیر (مشتری گذری فقط برای فاکتور عادی/پیش‌فاکتور)
  const customerOptionCount =
    customerResultOffset +
    (customerResultCount > 0
      ? customerResultCount
      : customerCreateVisible
        ? 1
        : 0);
  const openCreateCustomer = () => {
    setCustomerSearchOpen(false);
    setEditingCustomerProfile(false);
    setShowCreateCustomer(true);
  };

  const openEditCustomer = async () => {
    if (selectedCustomerId === null) return;
    setLoadingCustomerProfile(true);
    try {
      const profile = await fetchAdminUserProfile(selectedCustomerId);
      setEditingCustomerProfileUser(profile);
      setCustomerSearchOpen(false);
      setEditingCustomerProfile(true);
      setShowCreateCustomer(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setLoadingCustomerProfile(false);
    }
  };

  // ── نمایش ارقام — فقط برای خوانایی (موبایل ۴-۳-۴، فارسی وقتی سایت فارسی است) ──
  const formatPhoneDisplay = (raw: string, loc: string, mobile = false) => {
    const latin = normalizeAmountDigits(raw).replace(/\D/g, "");
    if (!latin) return "";
    // در موبایل بدون فاصله‌گذاری گروهی — فیلد باریک است و متن وسط‌چین
    // از دو طرف بیرون می‌زند (فیلدهای عددی باید وسط فرم بمانند).
    const grouped =
      !mobile && latin.length === 11
        ? `${latin.slice(0, 4)} ${latin.slice(4, 7)} ${latin.slice(7)}`
        : latin;
    return loc === "fa" ? toPersianDigits(grouped) : grouped;
  };
  const formatNationalCodeDisplay = (raw: string, loc: string) => {
    const latin = normalizeAmountDigits(raw).replace(/\D/g, "");
    if (!latin) return "";
    return loc === "fa" ? toPersianDigits(latin) : latin;
  };

  const parseUnitPrice = (value: string) => {
    const normalized = value
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/[٬،,\s]/g, "");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  };

  const createSale = useCreatePosSale();
  const updateSale = useUpdatePosSale();
  const createProforma = useCreateProforma();

  // ── حالت ویرایش فاکتور ──
  const { data: editingOrder } = usePosOrder(editingOrderId);
  const isEditing = editingOrderId !== null;
  const originalPaid = isEditing ? (editingOrder?.paid_amount ?? 0) : 0;

  // ── نرخ مالیات زنده (همان مقدار که بک‌اند روی final_amount اعمال می‌کند) ──
  const { data: liveTaxRate } = usePosTaxRate();

  // ── محاسبات سبد ──
  const cartTotals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    for (const item of cart) {
      const gross = item.unitPrice * item.qty;
      let rowDiscount = 0;
      if (item.discount > 0) {
        if (item.discountType === "percent") {
          rowDiscount = (gross * Math.min(item.discount, 100)) / 100;
        } else {
          rowDiscount = Math.min(item.discount, gross);
        }
      }
      subtotal += gross;
      discount += rowDiscount;
    }
    const taxable = Math.max(subtotal - discount, 0);
    const taxRate = liveTaxRate ?? 0; // با نرخ واقعی بک‌اند — نه صفر
    const tax = Math.round((taxable * taxRate) / 100);
    // دقیقاً مثل بک‌اند (PosOrderService): final = round(taxable + tax)
    const final = Math.round(taxable + (taxable * taxRate) / 100);
    const paid = paymentRows.reduce((sum, p) => sum + (p.amount || 0), 0);
    const payable = Math.round(final / 1000) * 1000;
    return { subtotal, discount, taxRate, tax, final, payable, paid, due: Math.max(payable - paid, 0) };
  }, [cart, paymentRows, liveTaxRate]);

  // ── رند کردن مبلغ قابل پرداخت به هزارگان (سه رقم آخر صفر) ──
  // پرداخت نقدی/کارتخوان با اسکناس و سکه‌ی زیر هزار انجام نمی‌شود؛
  // اختلاف (کمتر از ۱۰۰۰) به‌عنوان رندینگ پذیرفته می‌شود.
  const paymentTarget = isEditing
    ? Math.max(cartTotals.payable - originalPaid, 0)
    : cartTotals.payable;

  // ── پرداخت به مشتری — جمع فاکتور با ویرایش کمتر از مبلغ پرداخت‌شده است ──
  // مشتری طلبکار شده؛ مبلغ اضافه باید به او برگشت داده شود (پیش‌فرض: شارژ کیف پول).
  const overpayAmount = isEditing
    ? Math.max(originalPaid - cartTotals.payable, 0)
    : 0;
  const isPayoutMode = overpayAmount >= 1000;
  // مشتری ثبت‌نام‌شده؟ (کیف پول دارد) — در غیر این صورت فقط بازپرداخت نقدی/کارتخوان
  const editingCustomerIsRegistered = editingOrder?.wallet_customer_id != null;

  /* eslint-disable react-hooks/set-state-in-effect -- این effect با functional updater عمداً بعد از effect بازیابی پیش‌نویس و در همان flush اجرا می‌شود؛ انتقال به phase رندر ترتیب اعمال را نسبت به بازیابی پیش‌نویس عوض می‌کند */
  useEffect(() => {
    if (paymentAmountEdited) return;
    // در حالت پرداخت به مشتری، پیش‌فرضِ روش: شارژ کیف پول (مشتری ثبت‌نام‌شده) یا نقدی
    const payoutDefaultMethod: PosPaymentMethod = editingCustomerIsRegistered
      ? "wallet"
      : "cash";
    setPaymentRows((rows) =>
      rows.map((row, index) =>
        index === 0
          ? {
              ...row,
              method:
                isPayoutMode && (row.method === "cash" || row.method === "pos")
                  ? payoutDefaultMethod
                  : row.method,
              amount: isPayoutMode ? overpayAmount : paymentTarget,
            }
          : row
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentTarget, paymentAmountEdited, isPayoutMode, overpayAmount]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // ── Seed سبد و فرم از فاکتور در حال ویرایش (یک بار برای هر فاکتور) ──
  useEffect(() => {
    if (!isEditing || !editingOrder || seededEditingIdRef.current === editingOrder.id) {
      return;
    }
    seededEditingIdRef.current = editingOrder.id;
    setCart(
      (editingOrder.items ?? []).map((it) => ({
        variationId: it.variation_id,
        productId: it.product_id,
        name: it.product_name,
        variationName: it.variation_name ?? "",
        unitLabel: it.unit_label ?? null,
        price: it.unit_price,
        creditPrice: it.credit_price ?? null,
        maxQty: (it.stock ?? 0) + it.quantity, // موجودی فعلی + تعداد همین ردیف
        isCreditSale: it.is_credit_sale ?? false,
        qty: it.quantity,
        discount: it.discount_amount,
        discountType: "amount" as const,
        unitPrice: it.unit_price,
      }))
    );
    const soldTo = editingOrder.sold_to;
    const hasNamedCustomer = Boolean(soldTo?.name);
    setCustomer({
      name: soldTo?.name ?? "",
      phone: soldTo?.phone ?? "",
      nationalCode: soldTo?.national_code ?? "",
    });
    setWalkInCustomer(!hasNamedCustomer);
    setSelectedCustomerId(null);
    setInvoiceMode(editingOrder.invoice !== null ? "official" : "normal");
    // پرداخت‌ها: ردیف اول = باقیماندهٔ قابل پرداخت (برای تسویه در همان فرم)
    const due = Math.max(editingOrder.due_amount ?? 0, 0);
    setPaymentRows(due > 0 ? [{ method: "pos", amount: due, reference: "" }] : [{ method: "pos", amount: 0, reference: "" }]);
    setPaymentAmountEdited(false);
    setAutoRemainderPaymentIndex(null);
    setCashRemainderAmount(null);
    setShowInvoicesForm(false);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  }, [isEditing, editingOrder]);

  // هم‌ترازی انتهای نتایج جستجو با انتهای بخش پرداخت/جمع‌بندی
  useLayoutEffect(() => {
    const measure = () => {
      const results = searchResultsRef.current;
      const summary = paymentSummaryRef.current;
      if (typeof window === "undefined") return;
      if (window.innerWidth < 1024) {
        setSearchResultsHeight(null);
        return;
      }
      // دراپ‌داور بسته است — ارتفاع کهنه باید صفر شود وگرنه با باز شدن
      // بعدی، ارتفاع قدیمی (مثلاً مال viewport بلندتر) اعمال می‌شود و
      // چون دراپ‌داور absolute است، scrollHeight صفحه را می‌کشد و
      // اسکرول‌بار صفحه بی‌حد رشد می‌کند.
      if (!results || !summary) {
        setSearchResultsHeight((current) => (current === null ? current : null));
        return;
      }
      const resultsRect = results.getBoundingClientRect();
      const summaryRect = summary.getBoundingClientRect();
      const cartRect = cartSectionRef.current?.getBoundingClientRect();
      // در حالت پیش‌فاکتور بخش پرداخت/جمع‌بندی مخفی است و rect آن صفر
      // می‌شود — در آن حالت مرجع «پایین» لبهٔ پایینی سبد خرید است (مثل
      // حالت‌های دیگر که دراپ‌داون تا انتهای پنل پرداخت کشیده می‌شود)،
      // وگرنه ارتفاع دراپ‌داون صفر محاسبه می‌شد و نتایج جستجو نمایش داده نمی‌شد.
      const anchorBottom =
        summaryRect.height > 0
          ? summaryRect.bottom
          : cartRect && cartRect.height > 0
            ? cartRect.bottom
            : window.innerHeight;
      const nextHeight = anchorBottom - resultsRect.top;
      // سقف ایمنی: دراپ‌داور هرگز نباید از لبهٔ پایین viewport فراتر برود؛
      // وگرنه overflow صفحه می‌سازد و اسکرول‌بار صفحه رشد می‌کند.
      const viewportFloor = window.innerHeight - resultsRect.top - 8;
      const clampedHeight = Math.max(0, Math.min(nextHeight, viewportFloor));
      setSearchResultsHeight((current) =>
        current !== null && Math.abs(current - clampedHeight) < 1 ? current : clampedHeight
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (paymentSummaryRef.current) observer.observe(paymentSummaryRef.current);
    // سبد خرید هم observe می‌شود تا در حالت پیش‌فاکتور (بدون پنل پرداخت)
    // با تغییر ارتفاع سبد، ارتفاع دراپ‌داون نتایج هم به‌روز شود
    if (cartSectionRef.current) observer.observe(cartSectionRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [displayedSearchResults.length, searching, search, isProforma]);

  // ── افزودن محصول به سبد ──
  const addToCart = useCallback(
    (product: PosSearchProduct, variationId?: number) => {
      const variation =
        product.variations.find((v) => v.id === variationId) ??
        product.variations[0];
      if (!variation) return;

      setCart((prev) => {
        const existing = prev.find((c) => c.variationId === variation.id);
        if (existing) {
          if (existing.qty >= variation.quantity) {
            toast.error(t("admin.posInsufficientStock"));
            return prev;
          }
          return prev.map((c) =>
            c.variationId === variation.id ? { ...c, qty: c.qty + 1 } : c
          );
        }
        const useCredit =
          saleType === "credit" &&
          product.is_credit_sale &&
          variation.credit_price !== null &&
          variation.credit_price !== undefined;
        return [
          ...prev,
          {
            variationId: variation.id,
            productId: product.id,
            name: product.name,
            variationName: variation.name,
            unitLabel: product.unit_label,
            price: variation.price,
            creditPrice: variation.credit_price,
            maxQty: variation.quantity,
            isCreditSale: product.is_credit_sale,
            qty: 1,
            discount: 0,
            discountType: "amount",
            unitPrice: useCredit
              ? (variation.credit_price as number)
              : variation.final_price,
          },
        ];
      });
      setSearch("");
      setActiveProductIndex(-1);
      // فوکوس مجدد روی جستجو برای اسکن سریع
      setTimeout(() => searchInputRef.current?.focus(), 0);
    },
    [saleType, t]
  );

  // ── تغییر تعداد یک قلم از داخل لیست زندهٔ صفحهٔ اسکن (+/−) ──
  // افزایش تا سقف موجودی (maxQty)؛ کاهش تا ۱ و در صفر حذف قلم از سبد.
  const changeScanCartQty = useCallback(
    (variationId: number, delta: 1 | -1) => {
      setCart((prev) => {
        const item = prev.find((c) => c.variationId === variationId);
        if (!item) return prev;
        if (delta === 1) {
          if (item.qty >= item.maxQty) {
            toast.error(t("admin.posInsufficientStock"));
            return prev;
          }
          return prev.map((c) =>
            c.variationId === variationId ? { ...c, qty: c.qty + 1 } : c
          );
        }
        if (item.qty <= 1) {
          return prev.filter((c) => c.variationId !== variationId);
        }
        return prev.map((c) =>
          c.variationId === variationId ? { ...c, qty: c.qty - 1 } : c
        );
      });
    },
    [t]
  );

  // ── افزودن فوری با Enter بارکدخوان سخت‌افزاری ──
  const handleSearchKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && displayedSearchResults.length > 0) {
      e.preventDefault();
      setActiveProductIndex((index) =>
        Math.min(index + 1, displayedSearchResults.length - 1)
      );
      return;
    }
    if (e.key === "ArrowUp" && displayedSearchResults.length > 0) {
      e.preventDefault();
      setActiveProductIndex((index) =>
        index <= 0 ? displayedSearchResults.length - 1 : index - 1
      );
      return;
    }
    if (e.key === "Escape") {
      setActiveProductIndex(-1);
      return;
    }
    if (e.key !== "Enter") return;
    const value = search.trim();
    if (!value) return;
    e.preventDefault();
    if (activeProductIndex >= 0 && displayedSearchResults[activeProductIndex]) {
      addToCart(displayedSearchResults[activeProductIndex]);
      return;
    }
    try {
      const products = !searching && !searchDebouncing && searchResults.length
        ? searchResults
        : await queryClient.fetchQuery({
            queryKey: queryKeys.admin.posProducts(value),
        queryFn: ({ signal }) => fetchPosProducts(value, signal),
        staleTime: 30_000,
          });
      const product = products.find((item) => item.barcode === value) ?? products[0];
      if (product) addToCart(product);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("admin.posNoResults")
      );
    }
  };

  const selectCustomer = (selected: PosCustomerSearchResult) => {
    setCustomer({
      name: selected.name,
      phone: selected.mobile,
      nationalCode: selected.national_code,
    });
    setSelectedCustomerId(selected.id);
    setSelectedCustomerResult(selected);
    setWalkInCustomer(false);
    setCustomerSearchOpen(false);
    setActiveCustomerIndex(-1);
    if (issueInvoice) {
      if (!selected.national_code.trim()) {
        setTimeout(
          () =>
            document
              .getElementById("pos-customer-national-code-input")
              ?.focus(),
          0
        );
      } else {
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
    } else if (selected.mobile.trim()) {
      // مشتری دارای شماره موبایل — فوکوس روی جستجوی محصول برای تایپ/اسکن
      setTimeout(() => searchInputRef.current?.focus(), 0);
    } else {
      // مشتری بدون شماره موبایل — فیلد موبایل منتظر ورود شماره می‌ماند
      setTimeout(
        () => document.getElementById("pos-customer-phone-input")?.focus(),
        0
      );
    }
  };

  const selectWalkInCustomer = () => {
    setCustomer({ name: t("admin.posGuestCustomer"), phone: "", nationalCode: "" });
    setSelectedCustomerId(null);
    setSelectedCustomerResult(null);
    setWalkInCustomer(true);
    setCustomerSearchOpen(false);
    setActiveCustomerIndex(-1);
    // فاکتور رسمی با مشتری گذری سازگار نیست — به عادی برمی‌گردد
    // (پیش‌فاکتور با گذری سازگار است — سند است، فروش نیست)
    if (invoiceMode === "official") setInvoiceMode("normal");
    setTimeout(
      () => document.getElementById("pos-customer-phone-input")?.focus(),
      0
    );
  };

  const handleCustomerNameKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (customerSearchOpen) {
        setActiveCustomerIndex((index) =>
          Math.min(index + 1, customerOptionCount - 1)
        );
      } else if (customerLookupMissing) {
        // dropdown بسته — باز می‌شود و فلش روی گزینه «ایجاد مشتری» می‌نشیند
        setCustomerSearchOpen(true);
        setActiveCustomerIndex(customerOptionCount - 1);
      }
    } else if (event.key === "ArrowUp" && customerSearchOpen) {
      event.preventDefault();
      setActiveCustomerIndex((index) =>
        index <= 0 ? customerOptionCount - 1 : index - 1
      );
    } else if (event.key === "Enter") {
      if (searchingCustomers) {
        event.preventDefault();
        return;
      }
      const idx = activeCustomerIndex;
      const pickEnterOption = () => {
        // ردیف «ایجاد مشتری» آخرین گزینه است (وقتی نتیجه‌ای نباشد)
        if (customerCreateVisible && idx === customerOptionCount - 1) {
          openCreateCustomer();
        } else if (
          idx >= customerResultOffset &&
          idx < customerResultOffset + customerResultCount &&
          customerResultCount > 0
        ) {
          selectCustomer(displayedCustomerResults[idx - customerResultOffset]);
        } else if (hasWalkInOption && idx === 0) {
          selectWalkInCustomer();
        } else if (customerResultCount > 0) {
          selectCustomer(displayedCustomerResults[0]);
        } else if (customerCreateVisible) {
          openCreateCustomer();
        } else if (hasWalkInOption) {
          selectWalkInCustomer();
        }
      };
      if (customerSearchOpen) {
        event.preventDefault();
        pickEnterOption();
      } else if (customerLookupMissing) {
        // بعد از blur dropdown بسته است — Enter فرم ایجاد مشتری را باز می‌کند
        event.preventDefault();
        openCreateCustomer();
      }
    } else if (event.key === "Tab" && customerLookupMissing) {
      openCreateCustomer();
    } else if (event.key === "Escape") {
      setCustomerSearchOpen(false);
      setActiveCustomerIndex(-1);
    }
  };

  // آخرین وضعیت فیلدهای مشتری — برای اعتبارسنجی پاسخِ ناهمزمانِ جستجوی موبایل
  const customerSnapshotRef = useRef({
    phone: customer.phone,
    walkInCustomer,
    selectedCustomerId,
  });
  useEffect(() => {
    customerSnapshotRef.current = {
      phone: customer.phone,
      walkInCustomer,
      selectedCustomerId,
    };
  }, [customer.phone, walkInCustomer, selectedCustomerId]);

  // ── شناسایی مشتری ثبت‌شدهٔ سایت از روی شمارهٔ موبایل مشتری گذری ──
  // اگر برای مشتری گذری نامی وارد شده باشد و شمارهٔ موبایل کاملِ واردشده متعلق به
  // کاربر ثبت‌نام‌شدهٔ سایت باشد، با خروج از فیلد موبایل اطلاعات همان مشتری درج و
  // توست موفقیت نمایش داده می‌شود (فوکوسِ کاربر جابه‌جا نمی‌شود).
  const handleCustomerPhoneBlur = () => {
    if (!walkInCustomer) return;
    if (createSale.isPending || updateSale.isPending || createProforma.isPending) return;
    const name = customer.name.trim();
    if (!name || name === guestCustomerLabel) return;
    const phone = customer.phone.trim();
    if (!/^09\d{9}$/.test(phone)) return;
    void queryClient
      .fetchQuery({
        queryKey: queryKeys.admin.posCustomers(phone),
        queryFn: () => findPosCustomerByPhone(phone),
        staleTime: 2_000,
      })
      .then((match) => {
        const latest = customerSnapshotRef.current;
        if (
          !match ||
          !latest.walkInCustomer ||
          latest.selectedCustomerId !== null ||
          latest.phone.trim() !== phone
        ) {
          // در فاصلهٔ پاسخ فرم عوض شده — درج خودکار انجام نمی‌شود
          return;
        }
        setCustomer({
          name: match.name,
          phone,
          nationalCode: match.national_code,
        });
        setSelectedCustomerId(match.id);
        setSelectedCustomerResult(match);
        setWalkInCustomer(false);
        setCustomerSearchOpen(false);
        setActiveCustomerIndex(-1);
        toast.success(t("admin.posPhoneMatchedCustomer", { name: match.name }));
      })
      .catch(() => {
        /* خطای جستجو بی‌صدا رد می‌شود — فرم مشتری گذری سر جایش می‌ماند */
      });
  };

  const handleCustomerPhoneKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (
      event.key !== "Enter" ||
      issueInvoice ||
      !phoneEditable
    ) {
      return;
    }

    event.preventDefault();
    searchInputRef.current?.focus();
  };

  // ── اسکن بارکد/QR و افزودن فوری محصول به سبد ──
  const handleScan = async (value: string) => {
    setSearch(value);
    try {
      const products = await queryClient.fetchQuery({
        queryKey: queryKeys.admin.posProducts(value),
        queryFn: ({ signal }) => fetchPosProducts(value, signal),
        staleTime: 30_000,
      });
      // محصولات اسکن‌شده هم کش می‌شوند تا مودال اطلاعات بدون واکشی باز شود
      for (const product of products) {
        productsCacheRef.current.set(product.id, product);
      }
      const product =
        products.find((item) => item.barcode === value) ?? products[0];
      if (product) {
        addToCart(product);
      } else {
        toast.error(t("admin.posNoResults"));
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("admin.posNoResults")
      );
    }
  };

  // ── آپدیت خط سبد ──
  const updateCartItem = (variationId: number, patch: Partial<PosCartItem>) => {
    setCart((prev) =>
      prev.map((c) => (c.variationId === variationId ? { ...c, ...patch } : c))
    );
  };

  const removeCartItem = (variationId: number) => {
    setCart((prev) => prev.filter((c) => c.variationId !== variationId));
  };

  // ── نمایش زندهٔ ارقام فارسی در فیلد عددی — مستقل از زبان کیبورد سیستم (خواستهٔ کاربر):
  // تبدیل رقم‌ها ۱:۱ است؛ caret بر اساس «تعداد رقم‌های قبل از caret» در متن تازه بازگردانده می‌شود
  // (group=true: نمایش گروه‌بندی‌شدهٔ مبلغ با همان فرمت formatAmountDigits و عبور caret از میان
  // جداکننده‌ها تا بعدِ رقمِ هدف). بدون این، بازنویسی value توسط React caret را به انتها می‌برد. ──
  const applyNumericDigitDisplay = (input: HTMLInputElement, group = false): string => {
    const raw = input.value;
    const caret = input.selectionStart ?? raw.length;
    const latinRaw = normalizeAmountDigits(raw);
    const digitsBefore = (latinRaw.slice(0, caret).match(/\d/g) ?? []).length;
    const digits = latinRaw.replace(/\D/g, "");
    const display = group
      ? digits
        ? formatAmountDigits(Number(digits), locale)
        : ""
      : locale === "fa"
        ? toPersianDigits(digits)
        : digits;
    if (input.value !== display) {
      input.value = display;
      let position = 0;
      let seen = 0;
      const digitRe = /[0-9\u06F0-\u06F9\u0660-\u0669]/;
      while (position < display.length && seen < digitsBefore) {
        if (digitRe.test(display[position])) seen += 1;
        position += 1;
      }
      input.setSelectionRange(position, position);
    }
    return display;
  };

  // ── ورود دستی تعداد: فیلد در لوکل fa همیشه ارقام فارسی و وسط‌چین نشان می‌دهد (هر کیبوردی)؛
  // سبد همان لحظه با عدد نرمال‌شده و clamp به بازه [1, موجودی] به‌روز می‌شود؛ blur فرمت نهایی می‌دهد ──
  const handleQtyInput = (item: PosCartItem, input: HTMLInputElement) => {
    const display = applyNumericDigitDisplay(input);
    setQtyDrafts((prev) => ({ ...prev, [item.variationId]: display }));
    const digits = normalizeAmountDigits(display).replace(/\D/g, "");
    if (!digits) return; // بدون رقم وسط تایپ — مقدار سبد دست نمی‌خورد
    const parsed = Number(digits);
    if (Number.isFinite(parsed)) {
      updateCartItem(item.variationId, {
        qty: Math.min(Math.max(parsed, 1), item.maxQty),
      });
    }
  };

  // پایان تایپ (blur): پیش‌نویس پاک می‌شود و فیلد مقدار نهایی سبد را فارسی/گروه‌بندی‌شده نشان می‌دهد؛
  // اگر تایپ از سقف موجودی گذشته بود مثل دکمهٔ + توست موجودی می‌آید
  const commitQtyInput = (item: PosCartItem) => {
    const draft = qtyDrafts[item.variationId];
    setQtyDrafts((prev) => {
      if (prev[item.variationId] === undefined) return prev;
      const next = { ...prev };
      delete next[item.variationId];
      return next;
    });
    const normalized = draft
      ? normalizeAmountDigits(draft)
          .replace(/[٬،,\s]/g, "")
          .replace(/\D/g, "")
      : "";
    const parsed = normalized ? Number(normalized) : NaN;
    if (Number.isFinite(parsed) && parsed > item.maxQty) {
      toast.error(`${t("admin.posInsufficientStock")} — ${item.name}`);
    }
  };

  // ── تغییر نوع فروش (نقدی/امانی) ──
  const handleSaleTypeChange = (type: "cash" | "credit") => {
    // مشتری گذری یا فاکتور رسمی نمی‌تواند امانی بخرد
    if (type === "credit" && (walkInCustomer || issueInvoice)) {
      return;
    }
    setSaleType(type);
    setCart((prev) =>
      prev.map((c) => {
        const useCredit =
          type === "credit" && c.isCreditSale && c.creditPrice !== null;
        return {
          ...c,
          unitPrice: useCredit ? (c.creditPrice as number) : c.price,
        };
      })
    );
  };

  // ── تغییر نوع فاکتور (عادی/رسمی/پیش‌فاکتور) ──
  // با تغییر نوع، مشتری قبلی پاک می‌شود تا اپراتور مشتری مناسب را دوباره انتخاب کند.
  const handleInvoiceTypeChange = (mode: "normal" | "official" | "proforma") => {
    if (mode === invoiceMode) return;

    const productSearchHasFocus =
      document.activeElement === searchInputRef.current;
    const walkInPhoneHasFocus =
      walkInCustomer &&
      (invoiceMode === "normal" || invoiceMode === "proforma") &&
      (mode === "normal" || mode === "proforma") &&
      document.activeElement ===
        document.getElementById("pos-customer-phone-input");
    const hasCustomerName = Boolean(customer.name.trim());
    setInvoiceMode(mode);
    if (!hasCustomerName) {
      setCustomer({ name: "", phone: "", nationalCode: "" });
      setWalkInCustomer(false);
      setSelectedCustomerId(null);
    } else if (mode === "official" && walkInCustomer) {
      setCustomer({ name: "", phone: "", nationalCode: "" });
      setWalkInCustomer(false);
      setSelectedCustomerId(null);
      setSelectedCustomerResult(null);
    }
    setCustomerSearchOpen(false);
    setActiveCustomerIndex(-1);
    if (mode === "official" && saleType === "credit") handleSaleTypeChange("cash");
    if (!productSearchHasFocus && !walkInPhoneHasFocus) {
      setTimeout(() => {
        focusCustomerNameInput(true);
      }, 0);
    }
  };

  // ── مدیریت ردیف‌های پرداخت ──
  const lastRemainderToastRef = useRef(0);
  const updatePaymentRow = (idx: number, patch: Partial<PaymentRow>) => {
    setPaymentRows((prev) => {
      const next = prev.map((row, i) =>
        i === idx ? { ...row, ...patch } : row
      );
      if (idx > 0 && patch.amount !== undefined) {
        const totalDue = isPayoutMode ? overpayAmount : paymentTarget;
        const otherPayments = next.reduce(
          (sum, row, i) => (i === 0 || i === idx ? sum : sum + row.amount),
          0
        );
        const selectedAmount = Math.min(
          Math.max(0, patch.amount),
          Math.max(0, totalDue - otherPayments)
        );
        next[idx] = { ...next[idx], amount: selectedAmount };
        next[0] = {
          ...next[0],
          amount: Math.max(0, totalDue - otherPayments - selectedAmount),
        };
      } else if (idx === 0 && isPayoutMode && patch.amount !== undefined && next.length > 1) {
        const totalDue = overpayAmount;
        const balancingIndex =
          autoRemainderPaymentIndex !== null && autoRemainderPaymentIndex > 0
            ? autoRemainderPaymentIndex
            : next.length - 1;
        const otherPayments = next.reduce(
          (sum, row, i) =>
            i === 0 || i === balancingIndex ? sum : sum + row.amount,
          0
        );
        const firstAmount = Math.min(
          Math.max(0, patch.amount),
          Math.max(0, totalDue - otherPayments)
        );
        next[0] = { ...next[0], amount: firstAmount };
        next[balancingIndex] = {
          ...next[balancingIndex],
          amount: Math.max(0, totalDue - otherPayments - firstAmount),
        };
      }
      // مودال ثبت موبایل: با ویرایش مبلغ ردیف اول، بلافاصله روش نقدی با
      // مابه‌التفاوت درج/به‌روز می‌شود (مثل رفتار قبلی هنگام ثبت) و اگر مبلغ
      // به سقف رسید، ردیف نقدی صفر می‌شود
      if (idx === 0 && showMobileSubmitModal && patch.amount !== undefined) {
        const edited = Math.max(0, Math.round(patch.amount ?? 0));
        const targetAmount = isPayoutMode ? overpayAmount : paymentTarget;
        const remainder = Math.round(targetAmount - edited);
        const cashIdx = next.findIndex(
          (row, i) => i > 0 && row.method === "cash"
        );
        if (remainder > 0) {
          if (cashIdx >= 0) {
            next[cashIdx] = { ...next[cashIdx], amount: remainder };
          } else {
            next.push({ method: "cash", amount: remainder, reference: "" });
            const now = Date.now();
            if (now - lastRemainderToastRef.current > 2000) {
              lastRemainderToastRef.current = now;
              toast.error(t("admin.posPaymentMismatch"));
            }
          }
        } else if (cashIdx >= 0) {
          next[cashIdx] = { ...next[cashIdx], amount: 0 };
        }
      }
      return next;
    });
    if (patch.amount !== undefined) setPaymentAmountEdited(true);
  };

  // ── افزودن روش پرداخت جدید — مبلغ باقیمانده به‌طور خودکار در ردیف جدید ──
  const addPaymentRow = () => {
    setPaymentRows((prev) => {
      const paid = prev.reduce((sum, row) => sum + (row.amount || 0), 0);
      const targetAmount = isPayoutMode ? overpayAmount : paymentTarget;
      const remainder = Math.max(0, Math.round(targetAmount - paid));
      return [...prev, { method: "cash", amount: remainder, reference: "" }];
    });
  };

  // ── حذف روش پرداخت — مبلغ ردیف حذف‌شده به ردیف قبلی برمی‌گردد ──
  const removePaymentRow = (idx: number) => {
    setPaymentRows((prev) => {
      if (prev.length <= 1) return prev;
      const removed = prev[idx];
      const next = prev.filter((_, i) => i !== idx);
      const target = idx > 0 ? idx - 1 : 0;
      if (removed && removed.amount > 0 && next[target]) {
        next[target] = {
          ...next[target],
          amount: next[target].amount + removed.amount,
        };
      }
      return next;
    });
    setAutoRemainderPaymentIndex((current) => {
      if (current === idx) return null;
      return current !== null && current > idx ? current - 1 : current;
    });
  };

  // ── تزریق مبلغ قابل پرداخت به فیلد مبلغ پرداختی (کلیک روی «قابل پرداخت») ──
  // فقط وقتی کاربر مبلغ را دستی ویرایش کرده معنا دارد؛ کل سبد را به یک ردیف
  // پرداخت با مبلغ کامل برمی‌گرداند تا خطای تایپ مبلغ حذف شود.
  const canInjectFinalAmount = cart.length > 0;
  const injectFinalAmount = () => {
    if (!canInjectFinalAmount) return;
    setPaymentRows([{ method: "pos", amount: paymentTarget, reference: "" }]);
    setAutoRemainderPaymentIndex(null);
    // همگام‌سازی خودکار با تغییرات بعدی سبد از سر گرفته شود
    setPaymentAmountEdited(false);
  };

  const injectPayoutAmount = () => {
    setPaymentRows((rows) =>
      rows.map((row, index) => ({
        ...row,
        amount: index === 0 ? overpayAmount : 0,
      }))
    );
    setAmountDrafts((drafts) => {
      const next = { ...drafts };
      paymentRows.forEach((_, index) => delete next[`pay:${index}`]);
      return next;
    });
    setAutoRemainderPaymentIndex(null);
    setPaymentAmountEdited(true);
  };

  // ── ثبت فروش / ذخیرهٔ ویرایش ──
  const resetSaleForm = useCallback((focusCustomer = true) => {
    setCart([]);
    setCustomer({ name: "", phone: "", nationalCode: "" });
    setWalkInCustomer(false);
    setSelectedCustomerId(null);
    setSelectedCustomerResult(null);
    setCustomerSearchOpen(false);
    setActiveCustomerIndex(-1);
    setPaymentRows([{ method: "pos", amount: 0, reference: "" }]);
    setPaymentAmountEdited(false);
    setAutoRemainderPaymentIndex(null);
    setInvoiceMode("official");
    setEditingOrderId(null);
    setEditReason("");
    setSourceProformaId(null);
    setShowMobileSubmitModal(false);
    seededEditingIdRef.current = null;
    payoutReferenceRef.current = null;
    if (focusCustomer) {
      setTimeout(() => focusCustomerNameInput(true), 0);
    } else {
      document.getElementById("pos-customer-name-input")?.blur();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  }, [focusCustomerNameInput]);

  // کلیک «فروش حضوری» در سایدبار وقتی روی همین صفحه‌ایم، ناوبری same-URL است و کاری نمی‌کند —
  // در حالت تبدیل پیش‌فاکتور فرم باید به فروش عادی برگردد وگرنه کاربر بدون راه خروج گیر می‌کند
  useEffect(() => {
    if (!sourceProformaId) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.('a[href="/admin/pos"]')) resetSaleForm();
    };
    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, [sourceProformaId, resetSaleForm]);

  const buildSalePayload = (
    paymentsForSubmit: PaymentRow[]
  ): PosCreateSalePayload => {
    const customerName = customer.name.trim();
    const customerPhone = customer.phone.trim();
    return {
      customer_id: selectedCustomerId ?? undefined,
      customer:
        walkInCustomer && !customerPhone
          ? undefined
          : {
              ...(walkInCustomer
                ? {}
                : {
                    name: customerName || undefined,
                    first_name: customerName.split(" ")[0] || undefined,
                    last_name: customerName.split(" ").slice(1).join(" ") || undefined,
                    national_code: customer.nationalCode.trim() || undefined,
                  }),
              phone: customerPhone || undefined,
            },
      items: cart.map((c) => ({
        variation_id: c.variationId,
        quantity: c.qty,
        unit_price: c.unitPrice,
        discount: c.discount || undefined,
        discount_type: c.discountType,
      })),
      payments: paymentsForSubmit
        .filter((p) => p.amount > 0)
        .map((p) => ({
          method: p.method,
          amount: p.amount,
          reference: p.reference.trim() || undefined,
        })),
      sale_type: saleType,
      issue_invoice: issueInvoice,
      // پیش‌فاکتور مبدأ — بعد از ثبت سفارش، وضعیت آن «تبدیل‌شده» می‌شود
      source_proforma_id: sourceProformaId ?? undefined,
    };
  };

  // ── ثبت پرداخت به مشتری — مبلغ اضافه‌پرداختی فاکتور ویرایش‌شده ──
  // پیش‌فرض: شارژ کیف پول مشتری ثبت‌نام‌شده؛ سایر روش‌ها (نقدی/کارتخوان/کارت‌به‌کارت) هم قابل انتخاب‌اند.
  const submitPayout = (payoutRows: PaymentRow[]) => {
    if (editingOrderId === null) return;
    // شناسهٔ تازه برای هر ثبت — تلاش دوبارهٔ همان کلیک با کلید جدید می‌آید و
    // دوبار واریز کیف پول ممکن نیست (بک‌اند اضافه‌پرداخت را هم رد می‌کند).
    payoutReferenceRef.current = generatePayoutReference();
    const payload = buildSalePayload([]);
    updateSale.mutate(
      {
        orderId: editingOrderId,
        body: {
          items: payload.items,
          payments: [],
          payouts: payoutRows.map((row) => ({
            method: row.method,
            amount: row.amount,
          })),
          reason: editReason.trim(),
          payout_reference: payoutReferenceRef.current,
          sale_type: saleType,
          customer: payload.customer,
          discount_amount: 0,
          tax_rate: cartTotals.taxRate,
        },
      },
      {
        onSuccess: (order) => {
          successModalOpenRef.current = true;
          setLastOrder(order);
          setSuccessWasEdit(true);
          setPaidBeforeEdit(originalPaid);
          setShowSuccessModal(true);
          resetSaleForm(false);
        },
        onError: (err) => {
          toast.error(err.message || t("admin.posEditFailedMessage"));
        },
      }
    );
  };

  const submitSale = (paymentsForSubmit: PaymentRow[]) => {
    const payload = buildSalePayload(paymentsForSubmit);
    if (isEditing && editingOrderId !== null) {
      // ویرایش: بک‌اند پرداخت‌های قبلی را نگه می‌دارد و فقط پرداختِ جدید اضافه می‌شود
      // اطلاعات مشتری هم ارسال می‌شود تا اصلاح کد ملی/نام روی فاکتور اعمال شود
      updateSale.mutate(
        {
          orderId: editingOrderId,
          body: {
            items: payload.items,
            payments: payload.payments,
            reason: editReason.trim(),
            sale_type: saleType,
            customer: payload.customer,
            discount_amount: 0,
            tax_rate: cartTotals.taxRate,
          },
        },
        {
          onSuccess: (order) => {
            successModalOpenRef.current = true;
            setLastOrder(order);
            setSuccessWasEdit(true);
            setPaidBeforeEdit(originalPaid);
            setShowSuccessModal(true);
            resetSaleForm(false);
          },
          onError: (err) => {
            toast.error(err.message || t("admin.posEditFailedMessage"));
          },
        }
      );
      return;
    }
    createSale.mutate(payload, {
      onSuccess: (order) => {
        successModalOpenRef.current = true;
        setLastOrder(order);
        setSuccessWasEdit(false);
        setPaidBeforeEdit(null);
        setShowSuccessModal(true);
        resetSaleForm(false);
      },
      onError: (err) => {
        toast.error(err.message || t("admin.posFailedMessage"));
      },
    });
  };

  // ── ثبت پیش‌فاکتور از سبد فروش حضوری ──
  // از همان endpoint پیش‌فاکتورهای ادمین استفاده می‌کند؛ تخفیف درصدی به مبلغ قطعی تبدیل می‌شود
  const submitProforma = () => {
    const items = cart.map((c) => {
      const gross = c.unitPrice * c.qty;
      const discountAmount =
        c.discountType === "percent"
          ? Math.round((gross * Math.min(c.discount, 100)) / 100)
          : Math.min(c.discount, gross);
      return {
        product_variation_id: c.variationId,
        quantity: c.qty,
        ...(discountAmount > 0 ? { discount_amount: discountAmount } : {}),
      };
    });
    createProforma.mutate(
      {
        buyer_name: customer.name.trim() || undefined,
        buyer_national_code: customer.nationalCode.trim() || undefined,
        buyer_phone: customer.phone.trim() || undefined,
        tax_rate: cartTotals.taxRate > 0 ? cartTotals.taxRate : undefined,
        items,
      },
      {
        onSuccess: () => {
          toast.success(t("admin.posProformaCreated"));
          resetSaleForm();
        },
        onError: (err) => {
          toast.error(err.message || t("admin.posFailedMessage"));
        },
      }
    );
  };

  // ارسال مبلغ ردیف‌های کارتخوان به دستگاه (در صورت فعال‌بودن سرویس واسط) —
  // خروجی null یعنی تراکنش ناموفق/برقرار نشد و ثبت باید متوقف شود؛ در موفقیت
  // شماره پیگیری در reference ردیف‌ها نشسته می‌شود.
  const sendPosRowsToTerminal = async (
    rows: PaymentRow[]
  ): Promise<PaymentRow[] | null> => {
    const config = loadPosTerminalConfig();
    if (!config?.enabled || !config.url.trim()) return rows;
    const posRows = rows.filter(
      (row) => row.method === "pos" && row.amount > 0
    );
    if (posRows.length === 0) return rows;
    const annotated = [...rows];
    for (const row of posRows) {
      const result = await sendToTerminal(config, row.amount);
      if (!result.success) {
        toast.error(
          result.message === "unreachable"
            ? t("admin.posTerminalUnreachable")
            : result.message || t("admin.posTerminalFailed")
        );
        return null;
      }
      const index = annotated.indexOf(row);
      if (index !== -1) {
        annotated[index] = {
          ...row,
          reference: result.trace ?? result.rrn ?? row.reference,
        };
      }
    }
    return annotated;
  };

  const handleSubmit = async () => {
    if (cart.length === 0) {
      toast.error(t("admin.posCartEmpty"));
      return;
    }
    if (isEditing && editReason.trim().length < 3) {
      toast.error(t("admin.posEditReasonRequired"));
      return;
    }
    // پیش‌فاکتور: فقط سند صادر می‌شود — نه فروش، نه پرداخت، نه کسر موجودی
    if (isProforma) {
      submitProforma();
      return;
    }
    if (walkInCustomer && !customer.phone.trim()) {
      toast.warn(t("admin.posGuestCustomerPhoneRequired"));
      return;
    }
    if (
      locale === "fa" &&
      phoneEditable &&
      customer.phone.trim() &&
      !/^09\d{9}$/.test(customer.phone.trim())
    ) {
      toast.error(t("admin.posIranianMobileInvalid"));
      return;
    }
    // گارد محافظ: گذری خاموش ولی هیچ مشتری‌ای انتخاب/وارد نشده
    // (مسیرهای جانبی مثل بازیابی draft) — ثبت بدون خریدار ممنوع
    if (
      !walkInCustomer &&
      selectedCustomerId === null &&
      !customer.phone.trim() &&
      (!customer.name.trim() || customer.name.trim() === guestCustomerLabel)
    ) {
      toast.error(t("admin.posCustomerInfoRequired"));
      return;
    }
    if (issueInvoice && !customer.name.trim()) {
      toast.error(t("admin.posOfficialRequiresCustomer"));
      return;
    }
    if (issueInvoice && !customer.nationalCode.trim()) {
      toast.error(t("admin.posIssueInvoiceHint"));
      return;
    }

    // اعتبارسنجی موجودی
    for (const item of cart) {
      if (item.qty > item.maxQty) {
        toast.error(`${t("admin.posInsufficientStock")} — ${item.name}`);
        return;
      }
    }

    // در حالت ویرایش، هدفِ تسویه «باقیماندهٔ» فاکتور است نه جمع کامل
    const targetTotal = paymentTarget;
    const basePaymentRows = paymentRows.filter(
      (_, index) => index !== autoRemainderPaymentIndex
    );
    const basePaid = basePaymentRows.reduce((sum, row) => sum + row.amount, 0);
    const remainder = Math.round(targetTotal - basePaid);
    let paymentsForSubmit = paymentRows;

    // ── پرداخت به مشتری — جمع فاکتور با ویرایش کم شده و مبلغ اضافه باید برگشت داده شود ──
    if (isPayoutMode) {
      const payoutRows = paymentRows.filter((row) => row.amount > 0);
      const payoutSum = payoutRows.reduce((sum, row) => sum + row.amount, 0);
      const payoutRemainder = Math.round(overpayAmount - payoutSum);
      if (payoutRemainder > 0) {
        const existingRemainder =
          autoRemainderPaymentIndex === null
            ? undefined
            : paymentRows[autoRemainderPaymentIndex];
        if (
          existingRemainder?.method !== "cash" ||
          existingRemainder.amount !== payoutRemainder
        ) {
          const baseRows = paymentRows.filter(
            (_, index) => index !== autoRemainderPaymentIndex
          );
          const nextRows = [
            ...baseRows,
            {
              method: "cash" as const,
              amount: Math.max(
                0,
                Math.round(
                  overpayAmount -
                    baseRows.reduce((sum, row) => sum + row.amount, 0)
                )
              ),
              reference: "",
            },
          ];
          setPaymentRows(nextRows);
          setAutoRemainderPaymentIndex(nextRows.length - 1);
          toast.error(t("admin.posPayoutMismatch"));
          return;
        }
      } else if (payoutRemainder < 0) {
        toast.error(t("admin.posPayoutMismatch"));
        return;
      }
      if (payoutRows.some((row) => row.method === "wallet") && !editingCustomerIsRegistered) {
        toast.error(t("admin.posPayoutWalletGuest"));
        return;
      }
      submitPayout(payoutRows);
      return;
    }

    // ارسال مبلغ ردیف‌های کارتخوان به دستگاه — با تأیید تراکنش ادامه می‌یابد
    const terminalRows = await sendPosRowsToTerminal(basePaymentRows);
    if (terminalRows === null) return;

    // رندینگ: اختلاف زیر ۱۰۰۰ تومان (نتیجهٔ رند کردن قابل پرداخت به هزارگان)
    // پذیرفته می‌شود و به‌عنوان پرداخت کامل ثبت می‌گردد.
    if (remainder < 0 && Math.abs(remainder) < 1000) {
      paymentsForSubmit = terminalRows;
      if (autoRemainderPaymentIndex !== null) setPaymentRows(terminalRows);
      setAutoRemainderPaymentIndex(null);
      submitSale(paymentsForSubmit);
      return;
    }

    if (remainder < 0) {
      toast.error(t("admin.posPaymentMismatch"));
      return;
    }

    if (remainder > 0 && remainder < 1000) {
      // باقیماندهٔ رندینگ — پذیرفته می‌شود؛ ردیف‌های صفر حذف و ثبت ادامه می‌یابد
      paymentsForSubmit = terminalRows.filter((row) => row.amount > 0);
      if (autoRemainderPaymentIndex !== null) setPaymentRows(paymentsForSubmit);
      setAutoRemainderPaymentIndex(null);
      submitSale(paymentsForSubmit);
      return;
    }

    if (remainder > 0) {
      // مودال دریافت وجه باقیمانده — دکمه‌هایش همان روش‌هایی است که کاربر اضافه کرده
      if (terminalRows.some((row) => row.amount > 0)) {
        // رفرنس تراکنش‌های کارتخوان در state بنشیند تا مودال باقیمانده و ثبت از آن استفاده کنند
        setPaymentRows(terminalRows);
        setCashRemainderAmount(remainder);
        return;
      }
      // بدون ردیف پرداختِ مؤثر (رفتار قبلی): خطا + درج خودکار نقدی
      const existingRemainder =
        autoRemainderPaymentIndex === null
          ? undefined
          : paymentRows[autoRemainderPaymentIndex];
      if (
        existingRemainder?.method !== "cash" ||
        existingRemainder.amount !== remainder
      ) {
        const nextRows = [...terminalRows, {
          method: "cash" as const,
          amount: remainder,
          reference: "",
        }];
        const nextRemainderIndex = nextRows.length - 1;
        setPaymentRows(nextRows);
        setAutoRemainderPaymentIndex(nextRemainderIndex);
        toast.error(t("admin.posPaymentMismatch"));
        return;
      }
    } else {
      paymentsForSubmit = terminalRows;
      if (autoRemainderPaymentIndex !== null) setPaymentRows(terminalRows);
      setAutoRemainderPaymentIndex(null);
    }

    submitSale(paymentsForSubmit);
  };

  // ── تایید مودال دریافت وجه باقیمانده — ثبت ادامه می‌یابد ──
  // پرداخت باقیمانده به‌صورت ردیف جدید ثبت می‌شود (نه ادغام در ردیف موجود) تا
  // هر دو روش (کارتخوان + نقدی) در فاکتور و پیش‌نمایش نمایش داده شوند.
  // cash: دریافت نقدی از مشتری؛ pos: مبلغ باقیمانده به دستگاه کارتخوان ارسال می‌شود
  const confirmCashRemainder = async (method: PosPaymentMethod) => {
    if (cashRemainderAmount === null) return;
    // کارتخوان: مبلغ باقیمانده هم به دستگاه ارسال می‌شود (ردیف‌های قبلی ارسال شده‌اند)
    let remainderReference = "";
    if (method === "pos") {
      const sent = await sendPosRowsToTerminal([
        { method, amount: cashRemainderAmount, reference: "" },
      ]);
      if (!sent) return;
      remainderReference = sent[0]?.reference ?? "";
    }
    const base = paymentRows.filter(
      (_, index) => index !== autoRemainderPaymentIndex
    );
    const nextRows: PaymentRow[] = [
      ...base.filter((row) => row.amount > 0),
      { method, amount: cashRemainderAmount, reference: remainderReference },
    ];
    setPaymentRows(nextRows);
    setAutoRemainderPaymentIndex(null);
    setCashRemainderAmount(null);
    submitSale(nextRows);
  };

  // روش‌های مودال باقیمانده = همان روش‌هایی که کاربر در همین ثبت اضافه کرده
  const remainderMethods = useMemo(() => {
    if (cashRemainderAmount === null) return [] as PosPaymentMethod[];
    const added = new Set<PosPaymentMethod>();
    for (const row of paymentRows) {
      if (row.amount > 0) added.add(row.method);
    }
    return PAYMENT_METHODS.filter((method) => added.has(method.value)).map(
      (method) => method.value
    );
  }, [cashRemainderAmount, paymentRows]);

  // ── چاپ فاکتور ──
  const handlePrint = (order: PosOrder) => {
    setPrintOrder(order);
  };

  // کیبورد موبایل — با باز شدن کیبورد، شیت ثبت فروش به اندازهٔ ناحیهٔ پوشیده
  // بالا می‌آید و ارتفاعش محدود می‌شود تا فیلد مبلغ/کد ملی زیر کیبورد نرود.
  const [mobileSubmitKeyboardShift, setMobileSubmitKeyboardShift] = useState(0);
  const mobileSubmitSheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showMobileSubmitModal) return;
    const visualViewport = window.visualViewport;
    if (!visualViewport) return;
    const update = () => {
      const covered = Math.max(
        0,
        window.innerHeight - visualViewport.height - visualViewport.offsetTop
      );
      // نوسان‌های کوچک (نوار آدرس مرورگر و…) نادیده گرفته می‌شوند
      setMobileSubmitKeyboardShift(covered >= 60 ? Math.round(covered) : 0);
    };
    const raf = requestAnimationFrame(update);
    visualViewport.addEventListener("resize", update);
    visualViewport.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(raf);
      visualViewport.removeEventListener("resize", update);
      visualViewport.removeEventListener("scroll", update);
    };
  }, [showMobileSubmitModal]);

  // با هر تغییر ارتفاع کیبورد، فیلد فوکوس‌شده داخل ناحیهٔ قابل‌دید شیت دیده شود
  useEffect(() => {
    if (!mobileSubmitKeyboardShift) return;
    const raf = requestAnimationFrame(() => {
      const scroller = mobileSubmitSheetRef.current;
      const active = document.activeElement as HTMLElement | null;
      if (!scroller || !active || !scroller.contains(active)) return;
      const scrollerRect = scroller.getBoundingClientRect();
      const fieldRect = active.getBoundingClientRect();
      if (fieldRect.top >= scrollerRect.top && fieldRect.bottom <= scrollerRect.bottom) return;
      const target =
        fieldRect.top - scrollerRect.top - scroller.clientHeight / 2 + fieldRect.height / 2;
      scroller.scrollBy({ top: target });
    });
    return () => cancelAnimationFrame(raf);
  }, [mobileSubmitKeyboardShift]);

  // ── فرم ایجاد/ویرایش مشتری ──
  if (showCreateCustomer) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminUserCreatePanel
          key={editingCustomerProfile ? `edit-${editingCustomerProfileUser?.id ?? "loading"}` : "create"}
          initialValues={
            editingCustomerProfile
              ? undefined
              : { name: customer.name, mobile: customer.phone }
          }
          editUser={editingCustomerProfile ? editingCustomerProfileUser ?? undefined : undefined}
          focusMobileOnMount={!editingCustomerProfile}
          submitLabel={
            editingCustomerProfile
              ? t("admin.posEditCustomerAndContinue")
              : t("admin.posCreateCustomerAndContinue")
          }
          optionalCredentials
          lockRole
          onBack={() => {
            setShowCreateCustomer(false);
            setEditingCustomerProfile(false);
            setEditingCustomerProfileUser(null);
            // بازگشت بدون ایجاد — فوکوس روی جستجوی محصول
            setTimeout(() => searchInputRef.current?.focus(), 0);
          }}
          onCreated={(createdUser) => {
            setShowCreateCustomer(false);
            setEditingCustomerProfile(false);
            setEditingCustomerProfileUser(null);
            if (createdUser) {
              setCustomer({
                name: createdUser.name || customer.name,
                phone: String(createdUser.phone ?? createdUser.mobile ?? customer.phone),
                nationalCode: createdUser.national_code ?? customer.nationalCode,
              });
              setSelectedCustomerId(Number(createdUser.id));
              setWalkInCustomer(false);
            }
            // فوکوس فوری روی جستجوی محصول برای اسکن بارکد
            setTimeout(() => searchInputRef.current?.focus(), 0);
          }}
        />
      </div>
    );
  }

  // ── بلوک‌های مشترک فرم و مودال ثبت موبایل ──
  // در ویو موبایل، کد ملی (رسمی)، نوع فروش (عادی) و روش‌های پرداخت از فرم
  // محو می‌شوند و در مودالی که با «ثبت فروش» باز می‌شود ظاهر می‌شوند.
  const nationalCodeInput = (id: string) => (
    <Input
      id={id}
      label={t("admin.posCustomerNationalCode")}
      dir="ltr"
      contentCenter
      fillHeight={isMobileViewport}
      inputMode="numeric"
      maxLength={10}
      inputClassName="max-lg:text-lg max-lg:h-[42px] max-lg:min-h-0 max-lg:py-1.5"
      className="text-center placeholder:text-center"
      value={formatNationalCodeDisplay(customer.nationalCode, locale)}
      onChange={(e) =>
        setCustomer((c) => ({
          ...c,
          nationalCode: normalizeAmountDigits(e.target.value).replace(
            /\D/g,
            ""
          ).slice(0, 10),
        }))
      }
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (normalizeAmountDigits(customer.nationalCode).replace(/\D/g, "").length === 10) {
            searchInputRef.current?.focus();
          }
        }
      }}
    />
  );

  // فیلد موبایل: برای مشتری گذری و مشتریِ انتخاب‌شدهٔ بدونِ موبایل قابل ویرایش است؛
  // بعد از بازیابی پیش‌نویس نتیجهٔ انتخاب در دسترس نیست — با مقدار فعلی قضاوت می‌شود
  const phoneEditable =
    walkInCustomer ||
    (selectedCustomerId !== null &&
      (selectedCustomerResult
        ? !selectedCustomerResult.mobile.trim()
        : !customer.phone.trim()));

  const saleTypeInner = (
    <>
      <span className="shrink-0 font-dana-medium text-sm text-zinc-700 dark:text-white">
        {t("admin.posSaleType")}:
      </span>
      <div className="flex min-h-0 flex-1 items-center gap-1.5">
        {(["cash", "credit"] as const).map((type) => {
          // امانی فقط برای فاکتور رسمی مجاز نیست؛ با برگشت به فاکتور عادی دوباره فعال می‌شود
          const creditLocked = type === "credit" && issueInvoice;
          return (
            <button
              key={type}
              type="button"
              disabled={creditLocked}
              onClick={() => handleSaleTypeChange(type)}
              className={
                // flex-auto مثل دکمه‌های نوع فاکتور — در ستون auto گرید بیرون‌زدگی ندهد
                "flex-auto whitespace-nowrap rounded-xl px-2 py-2 text-sm transition " +
                (creditLocked
                  ? "cursor-not-allowed border border-gray-100 text-gray-300 opacity-60 dark:border-white/5 dark:text-gray-600"
                  : saleType === type
                    ? "bg-teal-600 font-dana-demibold text-white dark:bg-emerald-500"
                    : "border border-gray-200 text-gray-500 dark:border-white/10 dark:text-gray-300")
              }
            >
              {type === "cash"
                ? t("admin.posSaleTypeCash")
                : t("admin.posSaleTypeCredit")}
            </button>
          );
        })}
      </div>
      {saleType === "credit" && cart.some((item) => !item.isCreditSale) && (
        <span className="text-xs text-amber-700 dark:text-amber-400">
          {t("admin.posCreditPriceAlert")}
        </span>
      )}
    </>
  );

  const hasCardToCardPayment = paymentRows.some(
    (row) => row.method === "card_to_card"
  );
  const showPaymentReference = !isEditing;
  const renderPaymentsEditor = (opts?: { hideReference?: boolean }) => {
    const effectiveShowReference = showPaymentReference && !(opts?.hideReference ?? false);
    return (
    <div className="min-w-0 md:pe-4">
      <div
        className={`mb-1 grid items-end gap-1.5 ${
          isEditing
            ? hasCardToCardPayment
              ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_34px] md:grid-cols-[9rem_8rem_minmax(0,0.9fr)_minmax(0,1.3fr)_34px]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_34px] md:grid-cols-[8rem_8rem_minmax(0,1fr)_34px]"
            : effectiveShowReference
              ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_minmax(0,1fr)_34px]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_34px]"
        }`}
      >
        <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          روش پرداخت
        </span>
        <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          {t("admin.posPaymentAmount")} ({unitLabel})
        </span>
        {isEditing && hasCardToCardPayment && (
          <span className="whitespace-nowrap text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.posPaymentReference")}
          </span>
        )}
        {isEditing && (
          <span className="whitespace-nowrap text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.posEditReason")}
          </span>
        )}
        {!isEditing && effectiveShowReference && (
          <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
            {paymentRows[0]?.method === "card_to_card"
              ? t("admin.posPaymentReferenceTracking")
              : t("admin.posPaymentDescription")}
          </span>
        )}
        {/* تنظیمات کارتخوان — بین ستون توضیحات و دکمه افزودن؛ فقط وقتی روش کارتخوان انتخاب شده */}
        {paymentRows.some((row) => row.method === "pos") ? (
          <AdminPosTerminalSettings />
        ) : (
          <span />
        )}
      </div>
      <div className={`scrollbar-ghost flex flex-col gap-1.5 ${paymentRows.length > 2 ? "max-h-[9.5rem] overflow-y-auto pe-1" : "overflow-visible"}`}>
        {paymentRows.map((row, idx) => (
          <div
            key={idx}
            className={`grid items-center gap-1.5 ${
              isEditing
                ? hasCardToCardPayment
                  ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_34px] md:grid-cols-[9rem_8rem_minmax(0,0.9fr)_minmax(0,1.3fr)_34px]"
                  : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_34px] md:grid-cols-[8rem_8rem_minmax(0,1fr)_34px]"
                : effectiveShowReference
                ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_minmax(0,1fr)_34px]"
                : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_34px]"
            }`}
          >
            <div className="min-w-0">
              {isEditing ? (
                <div className="relative">
                  <button
                    type="button"
                    aria-label={t("admin.posPayments")}
                    aria-haspopup="listbox"
                    aria-expanded={paymentMethodDropdownIndex === idx}
                    onClick={() =>
                      setPaymentMethodDropdownIndex((openIndex) =>
                        openIndex === idx ? null : idx
                      )
                    }
                    className="flex h-[34px] w-full cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-white px-3 text-start text-sm text-zinc-700 max-lg:h-[42px] max-lg:text-lg dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  >
                    <span className="truncate">{t(PAYMENT_METHODS.find((method) => method.value === row.method)?.labelKey ?? PAYMENT_METHODS[0].labelKey)}</span>
                    <Icon
                      name="chevron-down"
                      className={`ms-1 h-4 w-4 shrink-0 transition-transform ${paymentMethodDropdownIndex === idx ? "rotate-180" : ""}`}
                    />
                  </button>
                  {paymentMethodDropdownIndex === idx && (
                    <div
                      role="listbox"
                      className="scrollbar-ghost absolute inset-x-0 top-full z-[70] mt-1 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-zinc-900 lg:bottom-full lg:top-auto lg:mb-1 lg:mt-0"
                    >
                      {PAYMENT_METHODS.map((method) => (
                        <button
                          key={method.value}
                          type="button"
                          role="option"
                          aria-selected={row.method === method.value}
                          onClick={() => {
                            updatePaymentRow(idx, {
                              method: method.value,
                              reference:
                                method.value !== "card_to_card"
                                  ? ""
                                  : row.reference,
                            });
                            setPaymentMethodDropdownIndex(null);
                          }}
                          className={`flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-start font-dana-medium text-sm text-zinc-800 transition dark:text-white ${
                            row.method === method.value
                              ? "bg-orange-50 dark:bg-orange-500/10"
                              : "hover:bg-gray-100 dark:hover:bg-white/10"
                          }`}
                        >
                          {t(method.labelKey)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <select
                  value={row.method}
                  onChange={(e) => {
                    const method = e.target.value as PosPaymentMethod;
                    updatePaymentRow(idx, { method });
                  }}
                  className="h-[34px] w-full appearance-none rounded-xl border border-gray-200 bg-white ps-3 pe-7 text-sm max-lg:h-[42px] max-lg:text-lg dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "left 8px center",
                  }}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {t(m.labelKey)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="relative min-w-0">
              <Input
                label={t("admin.posPaymentAmount")}
                hideLabel
                contentCenter={isMobileViewport}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={amountDrafts[`pay:${idx}`] ?? formatAmountInputValue(row.amount, locale, true)}
                inputClassName="h-[34px] py-1.5 text-lg max-lg:h-[42px] max-lg:text-lg max-lg:text-center"
                onChange={(e) => {
                  const display = applyNumericDigitDisplay(e.currentTarget, true);
                  setAmountDraft(`pay:${idx}`, display);
                  updatePaymentRow(idx, { amount: parseUnitPrice(display) });
                }}
                onBlur={() => setAmountDraft(`pay:${idx}`, undefined)}
              />
            </div>
            {((isEditing && row.method === "card_to_card") ||
              (!isEditing && effectiveShowReference)) && (
              <div className="min-w-0">
                <Input
                  label={!isEditing && row.method !== "card_to_card" ? t("admin.posPaymentDescription") : t("admin.posPaymentReference")}
                  aria-label={!isEditing && row.method !== "card_to_card" ? t("admin.posPaymentDescription") : t("admin.posPaymentReference")}
                  hideLabel
                  value={row.reference}
                  maxLength={100}
                  inputClassName={`h-[34px] py-1.5 max-lg:text-xs ${row.method === "card_to_card" ? "text-center" : ""}`}
                  onChange={(e) => updatePaymentRow(idx, { reference: e.target.value })}
                />
              </div>
            )}
            {isEditing &&
              hasCardToCardPayment &&
              row.method !== "card_to_card" && <div aria-hidden="true" />}
            {isEditing && idx === 0 && (
              <div className="relative min-w-0">
                <Input
                  id="pos-edit-reason-input"
                  label={t("admin.posEditReason")}
                  aria-label={t("admin.posEditReason")}
                  hideLabel
                  value={editReason}
                  autoComplete="off"
                  maxLength={500}
                  placeholder={t(
                    row.method === "card_to_card"
                      ? "admin.posEditReasonCardToCardPlaceholder"
                      : "admin.posEditReasonPlaceholder"
                  )}
                  trailingSlot={
                    <button
                      type="button"
                      aria-label={t("admin.posEditReason")}
                      aria-expanded={editReasonSuggestionsOpen}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setEditReasonSuggestionsOpen((open) => !open);
                        document.getElementById("pos-edit-reason-input")?.focus();
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                    >
                      <Icon
                        name="chevron-down"
                        className={`h-4 w-4 transition-transform ${editReasonSuggestionsOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  }
                  inputClassName="h-[34px] py-1.5 max-lg:text-xs"
                  onFocus={() => setEditReasonSuggestionsOpen(true)}
                  onBlur={() => window.setTimeout(() => setEditReasonSuggestionsOpen(false), 120)}
                  onChange={(event) => {
                    setEditReason(event.target.value);
                    setEditReasonSuggestionsOpen(true);
                  }}
                />
                {editReasonSuggestionsOpen && (
                  <div className="scrollbar-ghost absolute inset-x-0 top-full z-[70] mt-1 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-zinc-900 lg:bottom-full lg:top-auto lg:mb-1 lg:mt-0">
                    {[
                      t("admin.posEditReasonQuantity"),
                      t("admin.posEditReasonPrice"),
                      t("admin.posEditReasonDiscount"),
                      t("admin.posEditReasonCustomer"),
                      t("admin.posEditReasonPayment"),
                      t("admin.posEditReasonOther"),
                    ]
                      .filter((reason) => !editReason.trim() || reason.toLocaleLowerCase().includes(editReason.trim().toLocaleLowerCase()))
                      .map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setEditReason(reason);
                            setEditReasonSuggestionsOpen(false);
                            document.getElementById("pos-edit-reason-input")?.blur();
                          }}
                          className="flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-start font-dana-medium text-sm text-zinc-800 transition hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
                        >
                          {reason}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}
            {isEditing && hasCardToCardPayment && idx !== 0 && (
              <div aria-hidden="true" />
            )}
            {isEditing && !hasCardToCardPayment && idx !== 0 && (
              <div aria-hidden="true" />
            )}
            {idx === 0 ? (
              <button
                type="button"
                onClick={addPaymentRow}
                aria-label={t("admin.posAddPaymentRow")}
                title={t("admin.posAddPaymentRow")}
                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-gray-200 text-zinc-500 transition hover:border-orange-300/50 hover:text-orange-500 dark:border-white/15 dark:text-gray-400 dark:hover:text-orange-300"
              >
                <Icon name="plus" className="h-5 w-5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => removePaymentRow(idx)}
                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-red-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                aria-label={t("admin.posRemove")}
                title={t("admin.posRemove")}
              >
                <Icon name="trash" className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
    );
  };
  const paymentsEditor = renderPaymentsEditor();

  // محتوای جمع‌بندی — هم در فرم و هم در مودال ثبت موبایل استفاده می‌شود
  const summaryInner = (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex justify-between text-gray-500 dark:text-gray-300">
        <span>جمع کل</span>
        <span>{formatMoney(cartTotals.subtotal)}</span>
      </div>
      {cartTotals.discount > 0 && (
        <div className="flex justify-between text-red-500">
          <span>{t("admin.posDiscountTotal")}</span>
          <span>{formatMoney(cartTotals.discount)}</span>
        </div>
      )}
      {/* مالیات همیشه نمایش داده می‌شود — حتی با نرخ صفر */}
      <div className="flex justify-between text-gray-500 dark:text-gray-300">
        <span>
          {t("admin.posTax")} ({formatAmountDigits(cartTotals.taxRate, locale)}%)
        </span>
        <span>{formatMoney(cartTotals.tax)}</span>
      </div>
      {isEditing && originalPaid > 0 && (
        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
          <span>{t("admin.posPaid")}</span>
          <span>{formatMoney(originalPaid)}</span>
        </div>
      )}
      {/* باقیمانده فقط وقتی نمایش داده می‌شود که واقعاً مانده داشته باشد —
          فاکتور تسویه‌شده در حال ویرایش ردیف صفر نشان نمی‌دهد (پرداخت به مشتری جدا و همیشه نمایش) */}
      {(!isEditing || isPayoutMode || paymentTarget > 0) && (
        <div
          className={`flex justify-between border-t border-gray-100 pt-1 font-dana-demibold dark:border-white/10 ${
            isPayoutMode
              ? "text-red-500 dark:text-red-400"
              : isEditing && paymentTarget > 0
                ? "text-orange-500 dark:text-orange-300"
              : "text-zinc-800 dark:text-white"
          }`}
        >
          <span>
            {isPayoutMode
              ? t("admin.posOverpayment")
              : isEditing
                ? t("admin.posDue")
                : "قابل پرداخت"}
          </span>
          {isPayoutMode ? (
            <button
              type="button"
              onClick={injectPayoutAmount}
              className="cursor-pointer rounded-lg px-1 font-dana-demibold text-red-500 transition hover:text-red-600 dark:hover:text-red-400"
              title={t("admin.posPayToCustomer")}
              aria-label={t("admin.posPayToCustomer")}
            >
              {formatMoney(overpayAmount)}
            </button>
          ) : (
            <button
              type="button"
              onClick={injectFinalAmount}
              disabled={!canInjectFinalAmount || isProforma}
              title={canInjectFinalAmount ? t("admin.posInjectFinalAmount") : undefined}
              aria-label={canInjectFinalAmount ? t("admin.posInjectFinalAmount") : undefined}
              className={
                canInjectFinalAmount
                  ? "cursor-pointer rounded-lg px-1 font-dana-demibold text-orange-500 transition hover:text-orange-600 dark:text-orange-300 dark:hover:text-orange-200"
                  : "font-dana-demibold"
              }
            >
              {formatMoney(paymentTarget)}
            </button>
          )}
        </div>
      )}
    </div>
  );

  // بلوک جمع‌بندی فرم (در موبایل بدون جداکننده افقی بالای جمع کل)
  const summaryBlock = (
    <div
      className={`min-w-0 ${isProforma ? "" : "border-t border-gray-100 pt-2 dark:border-white/10 max-lg:border-t-0 max-lg:pt-0 md:border-s md:border-t-0 md:ps-4 md:pt-0"}`}
    >
      {summaryInner}
    </div>
  );

  const renderRevisionSnapshot = (
    title: string,
    snapshot: PosOrderRevisionSnapshot
  ) => (
    <div className="min-w-0 rounded-xl bg-gray-50 p-3 dark:bg-zinc-800/60">
      <h4 className="mb-2 font-dana-demibold text-sm text-zinc-800 dark:text-white">
        {title}
      </h4>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <span className="text-gray-500">{t("admin.posFinal")}</span>
        <span className="text-left">{formatMoney(snapshot.final_amount)}</span>
        <span className="text-gray-500">{t("admin.posPaid")}</span>
        <span className="text-left">{formatMoney(snapshot.paid_amount)}</span>
        <span className="text-gray-500">{t("admin.posDue")}</span>
        <span className="text-left">{formatMoney(snapshot.due_amount)}</span>
        <span className="text-gray-500">{t("admin.posTax")}</span>
        <span className="text-left">{formatMoney(snapshot.tax_amount)}</span>
        <span className="text-gray-500">{t("admin.posDiscountTotal")}</span>
        <span className="text-left">{formatMoney(snapshot.total_discount_amount)}</span>
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2 dark:border-white/10">
        <p className="mb-1 text-xs font-dana-medium text-gray-500">
          {t("admin.posRevisionItems")}
        </p>
        {snapshot.items.map((item, index) => (
          <div
            key={`${item.product_variation_id}-${index}`}
            className="flex justify-between gap-2 py-0.5 text-xs"
          >
            <span className="min-w-0 truncate">
              {item.product_name} {item.variation_name} × {item.quantity}
            </span>
            <span className="shrink-0">{formatMoney(item.total_price)}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2 dark:border-white/10">
        <p className="mb-1 text-xs font-dana-medium text-gray-500">
          {t("admin.posRevisionPayments")}
        </p>
        {snapshot.payments.length === 0 ? (
          <p className="text-xs text-gray-400">—</p>
        ) : (
          snapshot.payments.map((payment) => (
            <div
              key={payment.id}
              className="flex justify-between gap-2 py-0.5 text-xs"
            >
              <span>{paymentMethodLabel(payment.method)}</span>
              <span>{formatMoney(payment.amount)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const paymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      cash: "admin.posMethodCash",
      pos: "admin.posMethodPos",
      card_to_card: "admin.posMethodCardToCard",
      wallet: "admin.posMethodWallet",
      credit: "admin.posMethodCredit",
    };
    const label = labels[method];
    return label ? t(label) : method;
  };

  const renderRevision = (revision: PosOrderRevision) => (
    <article
      key={revision.id}
      className="rounded-2xl border border-gray-100 p-4 dark:border-white/10"
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 text-xs text-gray-500">
        <span>
          {t("admin.posRevisionDate")}:{" "}
          {new Date(revision.created_at).toLocaleString(locale)}
        </span>
        <span>
          {t("admin.posRevisionOperator")}:{" "}
          {revision.creator?.name ?? "—"}
        </span>
      </div>
      <p className="mb-3 text-sm text-zinc-700 dark:text-gray-200">
        <span className="font-dana-demibold">
          {t("admin.posRevisionReason")}:
        </span>{" "}
        {revision.reason}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {renderRevisionSnapshot(
          t("admin.posRevisionBefore"),
          revision.old_values
        )}
        {renderRevisionSnapshot(
          t("admin.posRevisionAfter"),
          revision.new_values
        )}
      </div>
      <div className="mt-3 border-t border-gray-100 pt-3 dark:border-white/10">
        <h4 className="mb-2 text-sm font-dana-demibold text-zinc-700 dark:text-gray-200">
          {t("admin.posRevisionJournal")}
        </h4>
        {revision.journal_entries.length === 0 ? (
          <p className="text-xs text-gray-400">
            {t("admin.posRevisionNoJournal")}
          </p>
        ) : (
          <div className="space-y-2">
            {revision.journal_entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl bg-gray-50 p-3 text-xs dark:bg-zinc-800/60"
              >
                <p className="font-dana-demibold text-zinc-700 dark:text-white">
                  {entry.entry_number} — {entry.description}
                </p>
                <div className="mt-2 space-y-1">
                  {entry.lines.map((line) => (
                    <div
                      key={line.id}
                      className="flex justify-between gap-2 text-gray-500 dark:text-gray-300"
                    >
                      <span>
                        {line.account.code} — {line.account.name}
                      </span>
                      <span className="shrink-0">
                        {t("admin.posRevisionDebit")}: {formatMoney(line.debit)}
                        {" / "}
                        {t("admin.posRevisionCredit")}: {formatMoney(line.credit)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} relative max-lg:z-0`}>
      {/* ── ردیف واحد: سه فیلد خریدار + دکمه فاکتورهای امروز در انتهای همان ردیف ── */}
      <div className={`shrink-0 ${isProforma
        ? "grid grid-cols-1 items-stretch gap-2 max-lg:grid-cols-3 lg:grid-cols-[1fr_1fr_auto_auto]"
        : issueInvoice
        ? "grid grid-cols-1 items-stretch gap-2 max-lg:grid-cols-6 lg:grid-cols-[auto_1.5fr_1fr_1fr_auto]"
        : "grid grid-cols-1 items-stretch gap-2 max-lg:grid-cols-3 lg:grid-cols-[1fr_1fr_auto_auto_auto]"
      }`}>
        {/* ویو موبایل: هر سه حالت — نام (⅔) + موبایل (⅓) یک ردیف؛ رسمی: کدملی + نوع فروش یک ردیف */}
        <div className="col-span-full flex h-[70px] flex-col gap-1.5 max-lg:col-span-full lg:col-span-1">
          <span className="shrink-0 font-dana-medium text-sm text-zinc-700 dark:text-white">
            {t("admin.posInvoiceType")}
          </span>
          <div className="flex min-h-0 flex-1 gap-1.5">
            {((isEditing || sourceProformaId
              ? (["normal", "official"] as const)
              : (["normal", "official", "proforma"] as const)
            ) as readonly ("normal" | "official" | "proforma")[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={invoiceMode === mode}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleInvoiceTypeChange(mode)}
                className={
                  // flex-auto (نه flex-1): هر دکمه حداقل به اندازهٔ متن خودش است
                  // وگرنه در حالت رسمی (ستون auto گرید) «پیش‌فاکتور» بیرون می‌زد
                  "flex-auto whitespace-nowrap rounded-xl px-2 py-2 text-sm transition " +
                  (invoiceMode === mode
                    ? "bg-teal-600 font-dana-demibold text-white dark:bg-emerald-500"
                    : "border border-gray-200 text-gray-500 dark:border-white/10 dark:text-gray-300")
                }
              >
                {t(
                  mode === "official"
                    ? "admin.posIssueInvoice"
                    : mode === "proforma"
                      ? "admin.posProformaInvoice"
                      : "admin.posRegularInvoice"
                )}
              </button>
            ))}
          </div>
        </div>
        <div
          className={`relative z-[60] ${issueInvoice ? "max-lg:col-span-4" : "max-lg:col-span-2"} ${
            customerSearchOpen ? "max-lg:z-[60]" : "max-lg:z-0"
          }`}
        >
          <div className="flex items-end gap-1">
            <div className="relative min-w-0 flex-1">
              <Input
                id="pos-customer-name-input"
                label={t("admin.posCustomerName")}
                value={customer.name}
                dir={locale === "fa" ? "rtl" : undefined}
                style={
                  locale === "fa"
                    ? { direction: "rtl", textAlign: "right" }
                    : undefined
                }
                enterAdvancesFocus={false}
                trailingSlot={
                  <button
                    type="button"
                    aria-label={t("admin.posCustomerName")}
                    aria-expanded={customerSearchOpen}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (customerSearchOpen) {
                        setCustomerSearchOpen(false);
                        return;
                      }

                      setCustomerSearchOpen(true);
                      if (customer.name.trim()) {
                        const input = document.getElementById(
                          "pos-customer-name-input"
                        );
                        if (input instanceof HTMLInputElement) {
                          input.focus();
                          input.setSelectionRange(
                            input.value.length,
                            input.value.length
                          );
                        }
                      }
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                  >
                    <Icon
                      name="chevron-down"
                      className={`h-4 w-4 transition-transform ${customerSearchOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                }
                onFocus={(event) => {
                  if (suppressCustomerDropdownOnFocusRef.current) {
                    suppressCustomerDropdownOnFocusRef.current = false;
                    setCustomerSearchOpen(false);
                  } else {
                    setCustomerSearchOpen(true);
                  }
                  if (walkInCustomer) event.currentTarget.select();
                }}
                onBlur={() => window.setTimeout(() => setCustomerSearchOpen(false), 120)}
                onKeyDown={handleCustomerNameKeyDown}
                onChange={(event) => {
                  const name = event.target.value;
                  setCustomer((current) => ({
                    name,
                    phone: selectedCustomerId === null ? current.phone : "",
                    nationalCode: selectedCustomerId === null ? current.nationalCode : "",
                  }));
                  setWalkInCustomer(false);
                  setSelectedCustomerId(null);
                  setSelectedCustomerResult(null);
                  setCustomerSearchOpen(true);
                  setActiveCustomerIndex(-1);
                }}
              />
              {customerSearchOpen && (
                <div className="scrollbar-ghost absolute inset-x-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-zinc-900">
                  {hasWalkInOption && (
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={selectWalkInCustomer}
                      className={`flex w-full items-center rounded-lg px-3 py-2 text-start font-dana-medium text-sm transition ${activeCustomerIndex === 0 ? "bg-orange-50 text-zinc-900 dark:bg-orange-500/10 dark:text-white" : "text-zinc-800 hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"}`}
                    >
                      {t("admin.posGuestCustomer")}
                    </button>
                  )}
                  {!walkInCustomer && (
                    <>
                      {hasWalkInOption && (
                        <div className="my-1 border-t border-gray-100 dark:border-white/10" />
                      )}
                      {displayedCustomerResults.length > 0 ? (
                        displayedCustomerResults.map((candidate, index) => (
                          <button
                            key={candidate.id}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectCustomer(candidate)}
                            className={`flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-start transition ${index + customerResultOffset === activeCustomerIndex ? "bg-orange-50 dark:bg-orange-500/10" : "hover:bg-gray-50 dark:hover:bg-white/5"}`}
                          >
                            <span className="font-dana-medium text-sm text-zinc-800 dark:text-white">
                              {candidate.name}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {[candidate.mobile, candidate.email].filter(Boolean).join(" · ")}
                            </span>
                          </button>
                        ))
                      ) : searchingCustomers ? (
                        <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                          {t("admin.posCustomerSearching")}
                        </p>
                      ) : customerLookupMissing ? (
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={openCreateCustomer}
                          data-active={
                            activeCustomerIndex === customerOptionCount - 1 || undefined
                          }
                          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start transition ${
                            activeCustomerIndex === customerOptionCount - 1
                              ? "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-300"
                              : "text-orange-500 hover:bg-orange-50 dark:text-orange-300 dark:hover:bg-orange-500/10"
                          }`}
                        >
                          <Icon name="plus" className="h-4 w-4 shrink-0" />
                          <span className="hidden whitespace-nowrap font-dana-medium text-sm sm:inline">
                            {t("admin.posCreateCustomerAndContinue")}
                          </span>
                          <span className="whitespace-nowrap font-dana-medium text-sm sm:hidden">
                            {t("admin.posNewCustomer")}
                          </span>
                        </button>
                      ) : (
                        <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                          {t("admin.posCustomerNoResults")}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
            {selectedCustomerId !== null && (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={openEditCustomer}
                title={t("admin.editUserTitle")}
                aria-label={t("admin.editUserTitle")}
                disabled={loadingCustomerProfile}
                className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 disabled:opacity-50 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
              >
                <Icon name="pencil-square" className="h-5 w-5 shrink-0" />
              </button>
            )}
          </div>
        </div>
        {/* wrapper: کلاس col-span باید روی آیتم گرید بنشیند، نه روی input داخلی */}
        <div className={`text-center ${issueInvoice ? "max-lg:col-span-2" : ""}`}>
          <Input
            id="pos-customer-phone-input"
            label={t("admin.posCustomerPhone")}
            dir="ltr"
            inputMode="numeric"
            contentCenter
            enterAdvancesFocus={false}
            readOnly={!phoneEditable}
            className="text-center placeholder:whitespace-nowrap"
            inputClassName="whitespace-nowrap placeholder:text-xs sm:placeholder:text-sm"
            value={formatPhoneDisplay(customer.phone, locale, isMobileViewport)}
            placeholder={
              phoneEditable
                ? isMobileViewport
                  ? "ورود موبایل"
                  : "موبایل را وارد کنید"
                : locale === "fa"
                  ? "—"
                  : "-"
            }
            onChange={(event) => {
              if (!phoneEditable) return;
              const digits = normalizeAmountDigits(event.target.value)
                .replace(/\D/g, "")
                .slice(0, locale === "fa" ? 11 : 20);
              const phone =
                locale !== "fa" || digits.length === 0
                  ? digits
                  : digits[0] !== "0"
                    ? ""
                    : digits.length > 1 && digits[1] !== "9"
                      ? "0"
                      : digits;
              setCustomer((current) => ({
                ...current,
                phone,
              }));
            }}
            onBlur={handleCustomerPhoneBlur}
            onKeyDown={handleCustomerPhoneKeyDown}
          />
        </div>
        {issueInvoice && (
          <div className="max-lg:hidden">
            {nationalCodeInput("pos-customer-national-code-input")}
          </div>
        )}
        {!issueInvoice && !isProforma && (
          <div className="flex h-[70px] flex-col gap-1.5 max-lg:col-span-3 max-lg:hidden">
            {saleTypeInner}
          </div>
        )}
        {/* تب فاکتورهای امروز — انتهای همان ردیف؛ در ویو موبایل نمایش داده نمی‌شود */}
        <div className="flex h-[70px] flex-col gap-1.5 max-lg:hidden">
          <span className="shrink-0 font-dana-medium text-sm text-zinc-700 dark:text-white">
            {t("admin.posInvoicesTab")}
          </span>
          <button
            type="button"
            onClick={() => setShowInvoicesForm(true)}
            className="flex min-h-0 flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana-demibold text-zinc-700 transition hover:border-orange-300/60 hover:bg-orange-50 dark:border-white/10 dark:bg-zinc-800 dark:text-white dark:hover:bg-orange-500/10"
          >
            <Icon name="document-text" className="h-4 w-4" />
            مشاهده
            {recentOrders.length > 0 && (
              <span className="badge-center rounded-full bg-orange-100 px-2 py-0.5 text-[11px] text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                {formatIntegerDigits(recentOrders.length, locale)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── ناحیه میانی: جستجو + سبد — باقی‌مانده ارتفاع دیوایس؛ در موبایل خودش اسکرول می‌شود ── */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 max-lg:overflow-y-auto">
      {/* ── نوار جستجو ── */}
      <div
        className={`relative z-50 shrink-0 ${
          displayedSearchResults.length > 0 || (searching && search.trim())
            ? "max-lg:z-[50]"
            : "max-lg:z-0"
        }`}
      >
        <AdminPanelSearchBar
          value={search}
          onChange={(value) => {
            setSearch(value);
            setActiveProductIndex(-1);
          }}
          onKeyDown={handleSearchKeyDown}
          inputRef={searchInputRef}
          placeholder={t("admin.posSearchPlaceholder")}
          inputClassName="font-dana"
          endAction={
            <AdminBarcodeScanButton
                size="md"
                onScan={handleScan}
                continuous
                className="pointer-events-auto"
                headerEnd={
                  <span className="badge-center rounded-full bg-orange-500/20 px-3 py-1 text-sm font-dana text-orange-300">
                    {formatAmountDigits(cart.length, locale)}
                  </span>
                }
                scanPanel={(close) => (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <p className="shrink-0 px-4 pb-1.5 pt-2 text-center font-dana-demibold text-xs text-white/90">
                      {t("admin.posScanCartTitle")}
                    </p>
                    {/* لیست زندهٔ اقلام — با هر اسکن همین‌جا دیده می‌شود (بج تعداد بالای صفحه است) */}
                    <div className="min-h-0 flex-1 overflow-y-auto px-2">
                      {cart.length === 0 ? (
                        <p className="px-2 py-5 text-center text-xs font-dana text-gray-500">
                          {t("admin.posScanCartEmpty")}
                        </p>
                      ) : (
                        cart.map((item) => (
                          <div
                            key={item.variationId}
                            className="flex items-center justify-between gap-3 border-b border-white/5 px-2 py-2 last:border-b-0"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-dana text-white">
                                {item.name}
                              </p>
                              {item.variationName ? (
                                <p className="truncate text-[11px] font-dana text-gray-400">
                                  {item.variationName}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {/* استپر تعداد: دو مربع گرد اطراف تعداد — راست افزایش، چپ کاهش */}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => changeScanCartQty(item.variationId, 1)}
                                  aria-label="افزایش تعداد"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 active:bg-white/25"
                                >
                                  <Icon name="plus" className="h-4 w-4" />
                                </button>
                                <span className="badge-center rounded-full bg-white/10 px-2.5 py-1 text-sm font-dana text-white">
                                  {formatAmountDigits(item.qty, locale)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => changeScanCartQty(item.variationId, -1)}
                                  aria-label="کاهش تعداد"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 active:bg-white/25"
                                >
                                  <Icon name="minus" className="h-4 w-4" />
                                </button>
                              </div>
                              <span className="min-w-[5.5rem] text-end text-xs font-dana tabular-nums text-gray-200">
                                {formatMoney(item.unitPrice * item.qty)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    {/* جمع‌بندی + پایان اسکن */}
                    <div className="shrink-0 space-y-1.5 border-t border-white/10 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2.5">
                      <div className="flex justify-between text-xs font-dana text-gray-400">
                        <span>جمع کل</span>
                        <span>{formatMoney(cartTotals.subtotal)}</span>
                      </div>
                      {cartTotals.taxRate > 0 && cartTotals.tax > 0 && (
                        <div className="flex justify-between text-xs font-dana text-gray-400">
                          <span>
                            {t("admin.posTax")} ({formatAmountDigits(cartTotals.taxRate, locale)}%)
                          </span>
                          <span>{formatMoney(cartTotals.tax)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-dana-demibold text-sm text-white">
                        <span>قابل پرداخت</span>
                        <span>{formatMoney(cartTotals.payable)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={close}
                        className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-dana-demibold text-white transition-colors hover:bg-orange-600"
                      >
                        {t("admin.posScanFinish")}
                      </button>
                    </div>
                  </div>
                )}
              />
          }
        />
          {(displayedSearchResults.length > 0 || (searching && search.trim())) && (
          <div
            ref={searchResultsRef}
            className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-2xl border border-gray-200 bg-white p-1 shadow-xl shadow-black/10 dark:border-white/15 dark:bg-zinc-900"
            style={searchResultsHeight !== null ? { height: searchResultsHeight } : undefined}
          >
              {displayedSearchResults.length === 0 ? (
                <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-300">
                  {t("admin.posProductSearching")}
                </p>
              ) : (
                <div
                  ref={searchResultsViewportRef}
                  className="flex min-h-0 h-full flex-col"
                >
                  <AdminListWithScrollbarRail
                    contentKey={`${search}-${displayedSearchResults.map((product) => product.id).join(",")}`}
                    snapRows={false}
                    listRingClassName="rounded-xl border-0 bg-white dark:bg-zinc-900"
                  >
                    <div role="listbox" aria-label={t("admin.posSearchPlaceholder")} className="flex flex-col gap-2 p-1">
                      {displayedSearchResults.map((product, index) => (
                        <div
                          key={product.id}
                          role="option"
                          aria-selected={index === activeProductIndex}
                          onMouseEnter={() => setActiveProductIndex(index)}
                          className={`flex items-center gap-3 rounded-xl border p-3 transition ${index === activeProductIndex ? "border-orange-300 bg-orange-50 dark:border-orange-300/50 dark:bg-orange-500/15" : "border-gray-200 bg-white hover:border-orange-200 dark:border-white/15 dark:bg-zinc-800"}`}
                        >
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-gray-50 dark:bg-zinc-700">
                            {product.main_image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={uploadedDisplayUrl(product.main_image)} alt={product.name} className="h-full w-full object-cover" />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-dana-medium text-sm text-zinc-700 dark:text-white">
                              {product.name}
                            </div>
                            <div className="truncate text-xs text-gray-400">
                              {product.category_name} • بارکد: {product.barcode ?? "—"}
                            </div>
                            {product.variations.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {product.variations.slice(0, 3).map((variation) => (
                                  <span key={variation.id} className="badge-center rounded-md bg-gray-50 px-1.5 py-0.5 text-[11px] text-gray-500 dark:bg-zinc-700 dark:text-gray-300">
                                    {variation.name || "پیش‌فرض"} • {formatMoney(variation.final_price)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <Button variant="primary" className="shrink-0 px-3 py-2 text-xs" onClick={() => addToCart(product)}>
                            افزودن
                          </Button>
                        </div>
                      ))}
                    </div>
                  </AdminListWithScrollbarRail>
                </div>
              )}
          </div>
        )}
        {!searching && search.trim() && searchResults.length === 0 && (
          <div className="absolute inset-x-0 top-full z-40 mt-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-400 shadow-lg dark:border-white/10 dark:bg-zinc-900">
            {t("admin.posNoResults")}
          </div>
        )}
      </div>

      {/* ── سبد خرید ── */}
      <div
        ref={cartSectionRef}
        className="relative flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-100 dark:border-white/10"
      >
        <div className="relative flex min-h-[8rem] flex-1 flex-col lg:min-h-0">
          {/* پیام سبد خالی: لایهٔ جداگانه روی همین ناحیه (بیرون از اسکرول‌کانتینر)
              تا همیشه دقیقاً وسط بخش سبد بنشیند و با اسکرول جابه‌جا نشود. */}
          {cart.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 pt-[41px]">
              <span className="text-center text-sm text-gray-400">{t("admin.posCartEmpty")}</span>
            </div>
          )}
          <div className="admin-list-scroller-hidden flex-1 overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm font-dana">
              <colgroup>
                <col className="w-[44px]" />
                <col className="max-lg:w-[160px]" />
                <col className="w-[120px]" />
                <col className="w-[144px]" />
                <col className="w-[110px] max-lg:w-[110px]" />
                <col
                  className={
                    cart.some((item) => item.discountType === "amount")
                      ? "w-[110px] max-lg:w-[276px]"
                      : "w-[110px] max-lg:w-[136px]"
                  }
                />
                <col className="w-[130px]" />
                <col className="w-[40px]" />
              </colgroup>
              <thead>
                <tr>
                  {["ردیف", t("admin.orderItemName"), t("admin.posPrice"), t("admin.posQty"), "نوع تخفیف", t("admin.posDiscount"), `${t("admin.posTotal")} ( ${unitLabel} )`, ""].map((heading, index) => (
                    <th
                      key={`${heading}-${index}`}
                      className={`admin-table-sticky-th sticky top-0 z-20 bg-gray-50 px-3 py-2.5 ${index === 1 ? "text-start" : "text-center"} align-middle font-dana-medium whitespace-nowrap text-zinc-600 dark:bg-zinc-800 dark:text-gray-300${index === 0 ? " rounded-tr-[15px]" : ""}${index === 7 ? " rounded-tl-[15px]" : ""}`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cart.length === 0 ? null : (
                  cart.map((item, index) => (
                    <tr key={item.variationId} className="border-t border-gray-100 dark:border-white/10">
                      <td className="px-3 py-2.5 text-center align-middle text-sm text-gray-500">{formatIntegerDigits(index + 1, locale)}</td>
                      <td className="min-w-0 px-2 py-2.5 align-middle text-zinc-700 dark:text-white">
                        {/* موبایل: نام یک‌خطی؛ خط تنوع/موجودی فقط دسکتاپ — کلیک روی نام: مودال اطلاعات محصول */}
                        <button
                          type="button"
                          onClick={() => openProductInfo(item)}
                          title={item.name}
                          className="block max-w-full cursor-pointer truncate text-start font-dana-medium transition hover:text-orange-500 dark:hover:text-orange-300"
                        >
                          {item.name}
                        </button>
                        <span className="block truncate text-xs text-gray-400 max-lg:hidden">
                          {item.variationName || "تنوع پیش‌فرض"} • موجودی: {formatIntegerDigits(item.maxQty, locale)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center align-middle">
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={amountDrafts[`price:${item.variationId}`] ?? formatAmountInputValue(item.unitPrice, locale, false)}
                          onChange={(e) => {
                            const display = applyNumericDigitDisplay(e.currentTarget, true);
                            setAmountDraft(`price:${item.variationId}`, display);
                            updateCartItem(item.variationId, { unitPrice: parseUnitPrice(display) });
                          }}
                          onBlur={() => setAmountDraft(`price:${item.variationId}`, undefined)}
                          aria-label={t("admin.posPrice")}
                          className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-center text-sm dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                        />
                      </td>
                      <td className="px-1.5 py-2.5 text-center align-middle">
                        {/* استپر تعداد: + و − در دو سمت فیلد ورود دستی — مربعی و هم‌قد فیلدهای کناری (۳۸×۳۸)؛
                            عرض ستون ۱۴۴px تا فیلد له نشود (له‌شدن = چسبیدن عدد به لبه در RTL) */}
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.qty >= item.maxQty) {
                                toast.error(`${t("admin.posInsufficientStock")} — ${item.name}`);
                                return;
                              }
                              updateCartItem(item.variationId, { qty: item.qty + 1 });
                            }}
                            aria-label="افزایش تعداد"
                            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base leading-none text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300"
                          >
                            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                              <path d="M12 20v-8m0 0V4m0 8h8m-8 0H4" />
                            </svg>
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            value={qtyDrafts[item.variationId] ?? formatIntegerDigits(item.qty, locale)}
                            onChange={(e) => handleQtyInput(item, e.currentTarget)}
                            onBlur={() => commitQtyInput(item)}
                            aria-label={t("admin.posQty")}
                            className="h-[38px] w-12 shrink-0 rounded-xl border border-gray-200 bg-white px-0.5 text-center text-sm font-dana-demibold tabular-nums text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (item.qty <= 1) {
                                removeCartItem(item.variationId);
                                return;
                              }
                              updateCartItem(item.variationId, { qty: item.qty - 1 });
                            }}
                            aria-label="کاهش تعداد"
                            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-base leading-none text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300"
                          >
                            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                              <path d="M20 12H4" />
                            </svg>
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center align-middle">
                        <select
                          value={item.discountType}
                          onChange={(e) => {
                            const nextType = e.target.value as "amount" | "percent";
                            const rowTotal = item.unitPrice * item.qty;
                            // درصد اصلی در state (فیلد مخفی) نگه داشته می‌شود؛
                            // برگشت به درصدی همان درصد را برمی‌گرداند، بدون بازمحاسبه
                            const next = switchPosDiscountType(item, nextType, rowTotal);
                            updateCartItem(item.variationId, {
                              discountType: next.discountType,
                              discount: Math.max(0, Math.round(next.discount)),
                              discountPercent: next.discountPercent,
                            });
                          }}
                          className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-1.5 text-center text-sm dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                        >
                          <option value="amount">{t("admin.flashSale.typeFixed")}</option>
                          <option value="percent">{t("admin.flashSale.typePercent")}</option>
                        </select>
                      </td>
                      <td className="px-3 py-2.5 text-center align-middle">
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={amountDrafts[`discount:${item.variationId}`] ?? formatAmountInputValue(item.discount, locale, true)}
                          onChange={(e) => {
                            const display = applyNumericDigitDisplay(e.currentTarget, true);
                            setAmountDraft(`discount:${item.variationId}`, display);
                            const parsed = parseUnitPrice(display);
                            const maxDiscount =
                              item.discountType === "percent"
                                ? 100
                                : item.unitPrice * item.qty;
                            updateCartItem(item.variationId, {
                              discount: Math.min(parsed, maxDiscount),
                              // ورودی دستی کاربر — درصد منبع قبلی دیگر معتبر نیست
                              ...clearPosDiscountPercent(),
                            });
                          }}
                          onBlur={() => setAmountDraft(`discount:${item.variationId}`, undefined)}
                          aria-label={t("admin.posDiscount")}
                          placeholder=""
                          className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-center text-sm dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center align-middle font-dana-demibold text-sm text-zinc-700 dark:text-white">
                        {formatMoneyNoUnit(item.unitPrice * item.qty - (item.discountType === "percent" ? (item.unitPrice * item.qty * Math.min(item.discount, 100)) / 100 : Math.min(item.discount, item.unitPrice * item.qty)))}
                      </td>
                      <td className="px-3 py-2.5 text-center align-middle">
                        <button type="button" onClick={() => removeCartItem(item.variationId)} className="text-red-400 transition hover:text-red-600" aria-label={t("admin.posRemove")}>
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* پرداخت‌ها — در پیش‌فاکتور فقط جمع‌بندی نمایش داده می‌شود */}
        <div
          ref={paymentSummaryRef}
          className={`grid shrink-0 grid-cols-1 gap-2 border-t border-gray-100 px-2 py-2.5 dark:border-white/10 max-lg:border-t-0 ${isProforma ? "" : isEditing && hasCardToCardPayment ? "md:grid-cols-[2.2fr_0.8fr] md:gap-1.5" : "md:grid-cols-[1.8fr_1.2fr] md:gap-1.5"}`}
        >
          <div className={`max-lg:hidden ${isProforma ? "hidden" : ""}`}>
            {paymentsEditor}
          </div>

          {summaryBlock}
        </div>
      </div>
      </div>

      {/* دکمه ثبت — بیرون کارت سبد، با فاصله مناسب از قاب کلی فرم */}
      <div className="shrink-0">
        {isEditing ? (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={createSale.isPending || updateSale.isPending || createProforma.isPending || cart.length === 0 || editReason.trim().length < 3}
              onClick={handleSubmit}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap`}
            >
              {createSale.isPending || updateSale.isPending || createProforma.isPending ? (
                t("admin.posEditSubmitting")
              ) : (
                <>
                  {t("admin.posEditInvoice")}
                  <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-[18px] w-[21px] shrink-0" />
                </>
              )}
            </button>
            <button
              type="button"
              disabled={createSale.isPending || updateSale.isPending}
              onClick={() => resetSaleForm()}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
            >
              {t("common.cancel")}
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={createSale.isPending || updateSale.isPending || createProforma.isPending || cart.length === 0}
              onClick={() => {
                // موبایل: کد ملی/نوع فروش/پرداخت‌ها در مودال ثبت‌اند — دکمه فقط مودال را باز می‌کند
                // (پیش‌فاکتور و ویرایش مثل قبل مستقیم ثبت می‌شوند)
                if (isMobileViewport && !isProforma && !isEditing) {
                  setShowMobileSubmitModal(true);
                  return;
                }
                handleSubmit();
              }}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap`}
            >
              {createSale.isPending || updateSale.isPending || createProforma.isPending ? (
                t("admin.posSubmitting")
              ) : (
                <>
                  {isProforma
                    ? t("admin.posSubmitProforma")
                    : sourceProformaId
                      ? t("admin.posSubmitAsInvoice")
                      : t("admin.posSubmit")}
                  <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-[18px] w-[21px] shrink-0" />
                </>
              )}
            </button>
            {sourceProformaId ? (
              <button
                type="button"
                disabled={createSale.isPending || updateSale.isPending || createProforma.isPending}
                onClick={() => {
                  resetSaleForm();
                  router.push("/admin/issued-invoices");
                }}
                className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
              >
                {t("common.cancel")}
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* ───────── مودال اطلاعات محصول (کلیک روی نام در سبد) ───────── */}
      {infoProduct && (
        <AdminPosProductInfoModal
          product={infoProduct}
          highlightVariationId={infoProductState?.variationId}
          onClose={() => setInfoProductState(null)}
        />
      )}

      {/* ───────── مودال ثبت موبایل — کد ملی/نوع فروش/پرداخت‌ها ───────── */}
      {showMobileSubmitModal && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-black/40"
          onClick={() => setShowMobileSubmitModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            ref={mobileSubmitSheetRef}
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-4 shadow-2xl dark:bg-zinc-900"
            style={
              mobileSubmitKeyboardShift
                ? {
                    transform: `translateY(-${mobileSubmitKeyboardShift}px)`,
                    maxHeight: `${Math.max(240, window.innerHeight - mobileSubmitKeyboardShift - 16)}px`,
                  }
                : undefined
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-morabba-medium text-zinc-800 dark:text-white">
                {isProforma
                  ? t("admin.posSubmitProforma")
                  : sourceProformaId
                    ? t("admin.posSubmitAsInvoice")
                    : t("admin.posSubmit")}
              </h3>
              <button
                type="button"
                onClick={() => setShowMobileSubmitModal(false)}
                aria-label={t("common.close")}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Icon name="x-mark" className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              {/* رسمی: کد ملی اینجا وارد می‌شود؛ نوع فروش برای رسمی نمایش داده نمی‌شود */}
              {issueInvoice &&
                nationalCodeInput("pos-modal-customer-national-code-input")}
              {/* عادی: نوع فروش (نقدی/امانی) اینجا انتخاب می‌شود */}
              {!issueInvoice && !isProforma && (
                <div className="flex flex-col gap-1.5">{saleTypeInner}</div>
              )}
              {renderPaymentsEditor({ hideReference: true })}
              {/* جمع‌بندی — همان بلوک فرم، داخل مودال هم نمایش داده می‌شود */}
              <div className="border-t border-gray-100 pt-3 dark:border-white/10">
                {summaryInner}
              </div>
            </div>
            <button
              type="button"
              disabled={createSale.isPending || updateSale.isPending || createProforma.isPending}
              onClick={handleSubmit}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} mt-4 w-full justify-center font-dana-demibold`}
            >
              {createSale.isPending || updateSale.isPending || createProforma.isPending ? (
                t("admin.posSubmitting")
              ) : (
                <>
                  {isProforma
                    ? t("admin.posSubmitProforma")
                    : sourceProformaId
                      ? t("admin.posSubmitAsInvoice")
                      : t("admin.posSubmit")}
                  <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-[18px] w-[21px] shrink-0" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ───────── مودال موفقیت ───────── */}
      {showSuccessModal && lastOrder && (
        <div
          ref={successModalRef}
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 outline-none"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
            <div className="mb-4 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                <svg
                  className="h-7 w-7 text-green-600 dark:text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
                {t(
                  successWasEdit
                    ? "admin.posEditSuccessMessage"
                    : "admin.posSuccessMessage"
                )}
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                {t("admin.posInvoice")}: {lastOrder.order_number}
              </p>
            </div>
            <div className="mb-4 flex flex-col gap-1 rounded-2xl bg-gray-50 p-3 text-sm dark:bg-zinc-800/60">
              {!successWasEdit && (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-300">
                    {t("admin.posFinal")}
                  </span>
                  <span className="font-dana-demibold">
                    {formatMoney(lastOrder.final_amount)}
                  </span>
                </div>
              )}
              {successWasEdit && paidBeforeEdit !== null && (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-300">
                    {t("admin.posPaidBeforeEdit")}
                  </span>
                  <span className="font-dana-demibold">
                    {formatMoney(paidBeforeEdit)}
                  </span>
                </div>
              )}
              {successWasEdit &&
              lastOrder.due_amount > 0 ? (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-300">
                    {t("admin.posDueFromCustomer")}
                  </span>
                  <span className="font-dana-demibold text-amber-700 dark:text-amber-400">
                    {formatMoney(lastOrder.due_amount)}
                  </span>
                </div>
              ) : successWasEdit &&
              paidBeforeEdit !== null &&
              paidBeforeEdit > lastOrder.final_amount ? (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-300">
                    {t("admin.posOverpayment")}
                  </span>
                  <span className="font-dana-demibold text-red-600 dark:text-red-400">
                    {formatMoney(paidBeforeEdit - lastOrder.final_amount)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-300">
                  {t(
                    successWasEdit
                      ? "admin.posPaidAfterEdit"
                      : "admin.posPaid"
                  )}
                </span>
                <span className="font-dana-demibold text-green-600 dark:text-green-400">
                  {formatMoney(lastOrder.paid_amount)}
                </span>
              </div>
              {!successWasEdit && lastOrder.due_amount > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-300">
                    {t("admin.posDue")}
                  </span>
                  <span className="font-dana-demibold text-amber-700 dark:text-amber-400">
                    {formatMoney(lastOrder.due_amount)}
                  </span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 whitespace-nowrap"
                onClick={() => handlePrint(lastOrder)}
              >
                {t("admin.posPrintInvoice")}
              </Button>
              <Button
                variant="primary"
                className="flex-1 whitespace-nowrap"
                onClick={() => {
                  setShowSuccessModal(false);
                  setLastOrder(null);
                  successModalOpenRef.current = false;
                  setTimeout(() => focusCustomerNameInput(true), 0);
                }}
              >
                {t("admin.posSuccessNewSale")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* مدال پیش‌نمایش و چاپ فاکتور */}
      <PosInvoicePrint
        order={printOrder}
        open={!!printOrder}
        onClose={() => setPrintOrder(null)}
      />

      {/* ───────── فرم فاکتورهای امروز ───────── */}
      {showInvoicesForm && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4 print:hidden">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
              <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
                {t("admin.posRecentSales")}
              </h3>
              <button
                type="button"
                onClick={() => setShowInvoicesForm(false)}
                className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={t("common.close")}
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            {/* نوار جستجو — بارکدخوان سخت‌افزاری + دوربین */}
            <div className="border-b border-gray-100 px-5 py-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <AdminPanelSearchBar
                    value={invoicesSearch}
                    onChange={(value) => setInvoicesSearch(value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const found = filteredInvoices[0];
                        if (found && found.kind !== "proforma") {
                          setPrintOrder(found);
                        }
                      }
                    }}
                    placeholder={t("admin.posInvoicesSearch")}
                    inputClassName="font-dana"
                    endAction={
                      <AdminBarcodeScanButton
                        size="md"
                        onScan={(value) => setInvoicesSearch(value)}
                        className="pointer-events-auto"
                      />
                    }
                  />
                </div>
              </div>
            </div>
            <div className="pos-invoices-scrollbar flex-1 overflow-y-auto px-5 pb-1 pt-1">
              <div className="py-4">
              {filteredInvoices.length === 0 && (
                <p className="py-8 text-center text-sm text-gray-400">
                  {invoicesSearch.trim()
                    ? t("admin.posInvoicesSearchEmpty")
                    : t("admin.posInvoicesEmpty")}
                </p>
              )}
              <div className="flex flex-col gap-2">
                {filteredInvoices.map((order) => (
                  <div
                    key={order.kind === "proforma" ? `proforma-${order.id}` : order.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 px-4 py-3 text-right transition hover:border-orange-200 dark:border-white/10 dark:hover:border-orange-300/30"
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-dana-medium text-zinc-700 dark:text-white">
                        {order.order_number}
                      </span>
                      <span className="block text-xs text-gray-400">
                        {order.kind === "proforma"
                          ? (order.buyer_name ?? t("admin.posGuestCustomer"))
                          : (order.sold_to?.name ?? t("admin.posGuestCustomer"))}{" "}
                        • {order.created_at_jalali}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
                        {formatMoney(order.final_amount)}
                      </span>
                      {order.kind === "proforma" ? (
                        // پیش‌فاکتور — سند است؛ وضعیت پرداخت ندارد
                        <span className="badge-center rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                          {t("admin.invoiceKindProforma")}
                        </span>
                      ) : (
                        <>
                          <span
                            className={
                              "badge-center rounded-md px-1.5 py-0.5 text-[11px] " +
                              (order.payment_status === "paid"
                                ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                                : order.payment_status === "partially_paid"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                                  : "bg-gray-50 text-gray-500 dark:bg-zinc-700 dark:text-gray-300")
                            }
                          >
                            {order.payment_status_label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRevisionOrder(order)}
                            title={t("admin.posRevisionHistoryOpen")}
                            aria-label={t("admin.posRevisionHistoryOpen")}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                          >
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={1.8}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
                              <path d="M3 3v5h5" />
                              <path d="M12 7v5l3 2" />
                            </svg>
                          </button>
                          {/* ویرایش — کنار بج وضعیت، قبل از آیکون چاپ */}
                          <button
                            type="button"
                            onClick={() => startEditInvoice(order)}
                            title={t("admin.posEditInvoiceAction")}
                            aria-label={t("admin.posEditInvoiceAction")}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                          >
                            <Icon name="pencil-square" className="h-4 w-4" />
                          </button>
                          {/* چاپ بدون باز کردن فاکتور */}
                          <button
                            type="button"
                            onClick={() => handlePrint(order)}
                            title={t("admin.posPrintInvoiceAction")}
                            aria-label={t("admin.posPrintInvoiceAction")}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-orange-50 hover:text-orange-500 dark:hover:bg-orange-500/10 dark:hover:text-orange-300"
                          >
                            <Icon name="printer" className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            </div>
          </div>
        </div>
      )}

      {revisionOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pos-revision-history-title"
            className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
              <h3
                id="pos-revision-history-title"
                className="font-dana-demibold text-lg text-zinc-800 dark:text-white"
              >
                {t("admin.posRevisionHistory")} — {revisionOrder.order_number}
              </h3>
              <button
                type="button"
                onClick={() => setRevisionOrder(null)}
                className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
                aria-label={t("common.close")}
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="pos-invoices-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
              {isLoadingRevisions ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  {t("admin.posRevisionLoading")}
                </p>
              ) : revisionsError ? (
                <p role="alert" className="py-8 text-center text-sm text-red-500">
                  {revisionsError.message}
                </p>
              ) : orderRevisions.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  {t("admin.posRevisionEmpty")}
                </p>
              ) : (
                orderRevisions.map(renderRevision)
              )}
            </div>
          </div>
        </div>
      )}

      {/* مودال دریافت وجه باقیمانده — بالاتر از مودال ثبت فروش (z-130 > z-120) */}
      {cashRemainderAmount !== null && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-zinc-900">
            <div className="mb-4 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-7 w-7 text-amber-700 dark:text-amber-400" />
              </div>
              <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
                {t("admin.posCashRemainderTitle")}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-300">
                {t("admin.posCashRemainderBody", {
                  amount: formatMoney(cashRemainderAmount),
                  words: numberToPersianWords(cashRemainderAmount) ?? "",
                })}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant="outline"
                className="flex-1 whitespace-nowrap"
                onClick={() => setCashRemainderAmount(null)}
              >
                {t("common.cancel")}
              </Button>
              {remainderMethods.map((method) => (
                <Button
                  key={method}
                  variant="primary"
                  className="min-w-[7.5rem] flex-1 whitespace-nowrap"
                  onClick={() => confirmCashRemainder(method)}
                >
                  {t(
                    PAYMENT_METHODS.find((m) => m.value === method)?.labelKey ??
                      "admin.posMethodCash"
                  )}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
