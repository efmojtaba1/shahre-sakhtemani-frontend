"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/atoms/Input";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { Icon } from "@/components/atoms/Icon";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { AdminProductCreatePanel } from "@/components/organisms/admin/AdminProductCreatePanel";
import { PartyFormPanel } from "./PartyFormPanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { fetchPosProduct, fetchPosProducts, usePosProductSearch } from "@/hooks/queries/use-pos";
import { queryKeys } from "@/lib/query/keys";
import { useAdminParties, usePartyPurchaseBalance } from "@/hooks/queries/use-admin-parties";
import type { AdminParty } from "@/hooks/queries/use-admin-parties";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import {
  useCreatePurchaseOrder,
  usePurchaseOrderDetail,
  usePurchaseOrders,
  useUpdatePurchaseOrder,
  useWarehouses,
} from "@/hooks/queries/use-admin-finance";
import type { PurchaseOrderPayload } from "@/hooks/queries/use-admin-finance";
import { PosCartTable } from "./admin-pos/PosCartTable";
import { PosPaymentsEditor } from "./admin-pos/PosPaymentsEditor";
import { PosInvoicesTabButton } from "./admin-pos/PosInvoicesTabButton";
import { PosSearchResults } from "./admin-pos/PosSearchResults";
import { PurchaseInvoicesModal } from "./PurchaseInvoicesModal";
import { PurchaseInvoiceDetailModal } from "./PurchaseInvoiceDetailModal";
import { PurchasePaymentDetailsModal } from "./PurchasePaymentDetailsModal";
import type { PurchaseDetailRow } from "./PurchasePaymentDetailsModal";
import { toast } from "react-toastify";
import { PosCustomerPhoneField } from "./admin-pos/PosCustomerPhoneField";
import { PosNationalCodeInput, PosSummaryInner } from "./admin-pos/PosFormSections";
import type { PosCustomer } from "./admin-pos/PosFormSections";
import {
  applyPaymentRowUpdate,
  applyTargetDelta,
  computePosCartTotals,
} from "./admin-pos/pos-selectors";
import { applyNumericDigitDisplay, parseUnitPrice } from "./admin-pos/pos-format";
import type { PaymentRow } from "./admin-pos/pos-types";
import type { PosCartItem, PosPaymentMethod, PosProductVariation, PosSearchProduct } from "@/types/pos";

type PartyOption = {
  id: number;
  name: string;
  mobile?: string | null;
  business_phone?: string | null;
  national_id?: string | null;
  economic_code?: string | null;
};

type SaleType = "cash" | "credit";

/** پرشدن داخل قاب پنل والد (AdminPurchaseOrdersPanel) بدون قاب تکراری */
const PANEL_FILL_CLASS = "flex min-h-0 w-full min-w-0 flex-1 flex-col gap-2";

/** روش‌های پرداخت فاکتور خرید به تفکیک نقدی/اعتباری */
const PURCHASE_METHODS: Record<SaleType, { value: PosPaymentMethod; labelKey: string }[]> = {
  cash: [
    // کارتخوان پیش‌فرض است (اول لیست) — ردیف تازه و بازگشتِ روش نامعتبر هم از آن می‌آید
    { value: "pos", labelKey: "admin.posMethodPos" },
    { value: "cash", labelKey: "admin.posMethodCash" },
    { value: "card_to_card", labelKey: "admin.posMethodCardToCard" },
  ],
  credit: [
    { value: "credit", labelKey: "admin.posMethodCreditNote" },
    { value: "cheque", labelKey: "admin.posMethodCheque" },
  ],
};

/** روش‌هایی که همین حالا پول جابه‌جا می‌کنند (نسیه و چک بدهی می‌مانند) */
const SETTLED_METHODS = new Set<PosPaymentMethod>(["cash", "pos", "card_to_card"]);

/**
 * فرم فاکتور خرید با همان چیدمان و اجزای فرم فروش حضوری (POS):
 * ردیف طرف حساب/تماس/کد ملی/کد اقتصادی/نوع خرید، نوار جستجوی محصول، سبد،
 * روش پرداخت و جمع‌بندی. فقط فیلدهایی نگه داشته شده‌اند که به ثبت فاکتور خرید نگاشت می‌شوند.
 */
export function AdminPurchaseInvoicePanel({
  initialProductId,
  onCancel,
  onProductFormOpenChange,
}: {
  /** ورود از پنل محصولات با ?product=ID */
  initialProductId?: number;
  /** دکمه لغو: بازگشت به لیست فاکتورهای خرید */
  onCancel?: () => void;
  /** باز شدن/بستن فرم ثبت محصول داخلی — والد کارت بیرونی را کنار می‌گذارد */
  onProductFormOpenChange?: (open: boolean) => void;
}) {
  const { t, locale, formatDateTime } = useLocale();
  const { formatMoney, formatMoneyNoUnit, unitLabel } = useCurrency();

  // ── محصول: همان هوک و جدول POS ──
  const [search, setSearch] = useState("");
  const [activeProductIndex, setActiveProductIndex] = useState(-1);
  const productSearch = usePosProductSearch(search);
  const searchResults = (productSearch.data ?? []) as PosSearchProduct[];
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const resultsViewportRef = useRef<HTMLDivElement | null>(null);
  const paymentSummaryRef = useRef<HTMLDivElement | null>(null);
  const cartSectionRef = useRef<HTMLDivElement | null>(null);
  const [searchResultsHeight, setSearchResultsHeight] = useState<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  // بستن لیست نتایج با پاک شدن متن یا کلیک بیرون فیلد
  const [searchResultsOpen, setSearchResultsOpen] = useState(true);

  // ── فاکتورهای خرید امروز (همان مودال فاکتورهای امروز POS) ──
  const [showInvoicesForm, setShowInvoicesForm] = useState(false);
  const [invoicesSearch, setInvoicesSearch] = useState("");
  const { data: purchaseOrders } = usePurchaseOrders();
  // مودال جزئیات/چاپ و ویرایش فاکتور خرید از لیست «فاکتورهای امروز»
  const [viewOrderId, setViewOrderId] = useState<number | null>(null);
  const [autoPrint, setAutoPrint] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const editingQuery = usePurchaseOrderDetail(editingOrderId);
  // فاکتوری که یک بار در فرم ریخته شده تا رفرش دوباره آن را بازنویسی نکند
  const prefilledOrderRef = useRef<number | null>(null);
  /** ویرایش فاکتور از لیست: مودال بسته و فرم با داده‌های فاکتور پر می‌شود */
  const startEditOrder = (id: number) => {
    prefilledOrderRef.current = null;
    setShowInvoicesForm(false);
    setViewOrderId(null);
    setEditingOrderId(id);
  };
  /** چاپ مستقیم از لیست: جزئیات باز می‌شود و بعد از رسیدن داده، خودش چاپ می‌کند */
  const startPrintOrder = (id: number) => {
    setViewOrderId(id);
    setAutoPrint(true);
  };
  // تاریخ امروز به وقت تهران — created_at هم با همان تایم‌زون ذخیره می‌شود
  const todayTehran = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(
    new Date()
  );
  const todayPurchaseInvoices = useMemo(
    () =>
      (purchaseOrders ?? [])
        .filter(
          (order) =>
            new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(
              new Date(order.created_at)
            ) === todayTehran
        )
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [purchaseOrders, todayTehran]
  );
  const filteredPurchaseInvoices = useMemo(() => {
    const q = invoicesSearch.trim();
    if (!q) return todayPurchaseInvoices;
    const norm = (v: string) => v.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    const needle = norm(q);
    return todayPurchaseInvoices.filter((order) =>
      [order.purchase_number, order.invoice_number ?? "", order.party?.name ?? order.supplier?.name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle.toLowerCase())
    );
  }, [todayPurchaseInvoices, invoicesSearch]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchResultsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // ── سبد ──
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});

  // ── طرف حساب ──
  const { data: parties = [] } = useAdminParties();
  const [party, setParty] = useState<PosCustomer>({ name: "", phone: "", nationalCode: "" });
  // کد اقتصادی طرف حساب — بیرون از PosCustomer چون اجزای POS آن را نمی‌شناسند
  const [economicCode, setEconomicCode] = useState("");
  const [partyId, setPartyId] = useState<number | null>(null);
  const [partyOpen, setPartyOpen] = useState(false);
  /** گزینهٔ فعال dropdown طرف حساب برای ناوبری با کلید جهت‌دار — -۱ یعنی هیچ‌کدام */
  const [activePartyIndex, setActivePartyIndex] = useState(-1);
  // مودال ثبت/ویرایش طرف حساب (party = ویرایش، null = ثبت جدید)
  const [partyModal, setPartyModal] = useState<{
    open: boolean;
    party: AdminParty | null;
    /** نام تایپ‌شده در فرم فاکتور برای پیش‌پر کردن ثبت جدید */
    initialName?: string;
  }>({
    open: false,
    party: null,
  });
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [dueDate, setDueDate] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  // ── نوع خرید: نقدی/اعتباری (جای نوع فاکتورهای POS) ──
  const [saleType, setSaleType] = useState<SaleType>("cash");
  // شماره فاکتور تامین‌کننده (فاکتور کاغذی همکار)
  const [invoiceNumber, setInvoiceNumber] = useState("");
  // انبار مقصد فاکتور (فروشنده ممکن است چند انبار داشته باشد)
  const [warehouseId, setWarehouseId] = useState("");
  // ── اطلاعات تکمیلی پرداخت (مودال پیش از ثبت) و یادداشت فاکتور ──
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [invoiceNote, setInvoiceNote] = useState("");

  // ── پرداخت‌ها: همان ویرایشگر POS ──
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([
    { method: "pos", amount: 0, reference: "" },
  ]);
  // مبلغی از بدهی قبلی طرف حساب که با کلیک روی آن به پرداختی اضافه شده (کلیک دوباره برمی‌گرداند)
  const [addedPartyBalance, setAddedPartyBalance] = useState(0);
  const [paymentMethodDropdownIndex, setPaymentMethodDropdownIndex] = useState<number | null>(null);
  const [editReason, setEditReason] = useState("");
  const [editReasonSuggestionsOpen, setEditReasonSuggestionsOpen] = useState(false);

  const create = useCreatePurchaseOrder();
  const update = useUpdatePurchaseOrder();

  // ── انبار مقصد: انبارهای خودمان + انبارهای فروشندگانی که پنل فروش دارند ──
  // کالای خریداری‌شده در انبار ما نگه‌داری می‌شود؛ فروشنده‌ای هم که با پنل ما
  // کار می‌کند باید بتواند انبار متعلق به خودش را انتخاب کند. انبارهای خودمان
  // اول لیست می‌آیند و نام فروشنده در برچسب می‌آید تا انبارها اشتباه نشوند.
  const warehousesQuery = useWarehouses();
  const warehouseOptions = useMemo(
    () =>
      (warehousesQuery.data ?? [])
        .filter((w) => w.status !== 0)
        .sort((a, b) => {
          const ownA = a.supplier_id === null ? 0 : 1;
          const ownB = b.supplier_id === null ? 0 : 1;
          if (ownA !== ownB) return ownA - ownB;
          if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
          return a.name.localeCompare(b.name, "fa");
        })
        .map((w) => ({
          value: String(w.id),
          label: w.supplier_name ? `${w.name} — ${w.supplier_name}` : w.name,
        })),
    [warehousesQuery.data]
  );
  const cartTotals = useMemo(
    () => computePosCartTotals(cart, paymentRows, 0),
    [cart, paymentRows]
  );
  // مبلغ قابل پرداخت فاکتور خرید: مبلغ دقیق سبد (بدون رند هزارگان پرداخت نقدی فروش)
  const paymentTarget = cartTotals.final;
  // مبلغ موثر ردیف اول = قابل پرداخت + بدهی قبلی که با کلیک روی آن اضافه شده
  const effectivePaymentTarget = paymentTarget + addedPartyBalance;
  const isMobileViewport = false;

  // بدهی قبلی طرف حساب در بخش جمع‌بندی
  const balanceQuery = usePartyPurchaseBalance(partyId ? String(partyId) : "");
  // نوع خرید هر ردیف (ردیف اول از منوی اصلی نوع خرید تبعیت می‌کند)
  const rowSaleType = (row: PaymentRow, idx: number): SaleType =>
    idx === 0 ? saleType : (row.saleType ?? saleType);
  const partyBalance = balanceQuery.data?.balance ?? 0;

  /**
   * بدهی اضافه‌شده را برمی‌گرداند (طرف حساب عوض شده). از ردیف‌ها دستی کم نکن:
   * با صفر شدن، مبلغ هدف کمتر می‌شود و effect هم‌گام‌سازی خودش اختلاف را از ردیف‌ها برمی‌دارد
   * (وگرنه دو بار کم می‌شود).
   */
  const dropAddedPartyBalance = () => {
    if (addedPartyBalance !== 0) setAddedPartyBalance(0);
  };

  /**
   * کلیک روی مبلغ بدهی قبلی: همان مبلغ به ردیف اول پرداخت اضافه می‌شود تا با
   * فاکتور فعلی تسویه شود؛ کلیک دوباره برمی‌گرداند تا دو بار اضافه نشود.
   */
  const togglePartyBalance = () => {
    if (partyId === null || partyBalance <= 0) return;
    // فقط مبلغ هدف را عوض کن؛ effect هم‌گام‌سازی همان اختلاف را به ردیف‌های پرداخت می‌دهد
    setAddedPartyBalance(addedPartyBalance > 0 ? 0 : partyBalance);
  };

  const setAmountDraft = (key: string, value: string | undefined) =>
    setAmountDrafts((d) => {
      const next = { ...d };
      if (value === undefined) delete next[key];
      else next[key] = value;
      return next;
    });
  const addPaymentRow = () =>
    setPaymentRows((rows) => {
      const paid = rows.reduce((sum, row) => sum + (row.amount || 0), 0);
      return [
        ...rows,
        {
          // ردیف‌های اضافه در فاکتور اعتباری پیش‌فرض «چک» هستند
          method: saleType === "credit" ? "cheque" : PURCHASE_METHODS.cash[0].value,
          // مبلغ ردیف جدید = باقی‌مانده تا مبلغ قابل پرداخت (مثل POS)
          amount: Math.max(0, Math.round(effectivePaymentTarget - paid)),
          reference: "",
          saleType,
        },
      ];
    });
  const updatePaymentRow = (idx: number, patch: Partial<PaymentRow>) => {
    setPaymentRows(
      (rows) =>
        applyPaymentRowUpdate(rows, idx, patch, {
          isPayoutMode: false,
          overpayAmount: 0,
          paymentTarget: effectivePaymentTarget,
          autoRemainderPaymentIndex: null,
          showMobileSubmitModal: false,
        }).rows
    );
  };
  const removePaymentRow = (idx: number) => {
    setPaymentRows((rows) => {
      const next = rows.filter((_, i) => i !== idx);
      if (next.length === 0) return next;
      // مبلغ ردیف اول = باقی‌مانده تا مبلغ قابل پرداخت؛ با حذف ردیف، مبلغش به ردیف اول برمی‌گردد
      const others = next.slice(1).reduce((sum, row) => sum + (row.amount || 0), 0);
      return next.map((row, i) =>
        i === 0 ? { ...row, amount: Math.max(0, Math.round(effectivePaymentTarget - others)) } : row
      );
    });
  };

  // با تغییر نوع خرید، روش‌های نامعتبر ردیف‌های پرداخت به روش معتبر تبدیل می‌شوند
  const changeSaleType = (next: SaleType) => {
    setSaleType(next);
    const allowed = PURCHASE_METHODS[next].map((m) => m.value);
    setPaymentRows((rows) =>
      rows.map((row, idx) =>
        idx !== 0 || allowed.includes(row.method) ? row : { ...row, method: allowed[0] }
      )
    );
  };

  // تغییر نوع خرید یک ردیف: روش نامعتبر همان ردیف با پیش‌فرض جدید عوض می‌شود (اعتباری = چک)
  const changeRowSaleType = (idx: number, next: SaleType) => {
    const allowed = PURCHASE_METHODS[next].map((m) => m.value);
    updatePaymentRow(idx, {
      saleType: next,
      ...(allowed.includes(paymentRows[idx]?.method ?? "")
        ? {}
        : { method: next === "credit" ? "cheque" : allowed[0] }),
    });
  };

  // با هر تغییر مبلغ هدف (سبد، تعداد، بدهی اضافه‌شده) فقط «اختلاف» روی ردیف‌ها
  // توزیع می‌شود: مبلغ دستی کاربر پاک نمی‌شود ولی جمع ردیف‌ها همیشه متعادل می‌ماند.
  const previousPaymentTargetRef = useRef(effectivePaymentTarget);
  useEffect(() => {
    const previous = previousPaymentTargetRef.current;
    previousPaymentTargetRef.current = effectivePaymentTarget;
    const delta = effectivePaymentTarget - previous;
    if (delta === 0) return;
    setPaymentRows((rows) => applyTargetDelta(rows, delta));
  }, [effectivePaymentTarget]);

  // ── ویرایش فاکتور خرید: فرم با اقلام و پرداخت‌های فاکتور پیش‌نویس پر می‌شود ──
  useEffect(() => {
    const order = editingQuery.data;
    if (!order || editingOrderId === null || prefilledOrderRef.current === order.id) return;
    prefilledOrderRef.current = order.id;

    const nextCart: PosCartItem[] = order.items.map((item) => ({
      variationId: item.product_variation_id,
      productId: item.product_id,
      name: item.product_name ?? "",
      variationName: item.variation_name ?? "",
      unitLabel: null,
      price: item.unit_cost,
      creditPrice: null,
      maxQty: 100000,
      isCreditSale: false,
      qty: item.quantity_ordered,
      discount: item.discount_amount,
      discountType: "amount",
      unitPrice: item.unit_cost,
    }));
    const loadedRows: PaymentRow[] = (order.payments ?? []).map((row) => ({
      method: row.method as PosPaymentMethod,
      amount: row.amount,
      reference: row.reference ?? "",
      saleType: row.payment_type === "credit" ? "credit" : "cash",
      dueDate: row.due_at ?? "",
      bankName: row.bank_name ?? "",
      sayadId: row.sayad_id ?? "",
      chequeSerial: row.serial_number ?? "",
      cardLast4: row.card_last4 ?? "",
    }));
    const nextRows: PaymentRow[] =
      loadedRows.length > 0 ? loadedRows : [{ method: "pos", amount: 0, reference: "" }];

    setCart(nextCart);
    setQtyDrafts({});
    setAmountDrafts({});
    setPaymentRows(nextRows);
    setPartyId(order.party_id ?? null);
    setParty({
      name: order.party?.name ?? order.supplier?.name ?? "",
      phone: order.party?.mobile ?? "",
      nationalCode: order.party?.national_id ?? "",
    });
    setEconomicCode(order.party?.economic_code ?? "");
    // نوع خرید ردیف اول از خود ردیف اول (نه فقط نوع کلی فاکتور)
    setSaleType(nextRows[0]?.saleType ?? (order.payment_type === "credit" ? "credit" : "cash"));
    setInvoiceNumber(order.invoice_number ?? "");
    setWarehouseId(order.warehouse_id ? String(order.warehouse_id) : "");
    setDueDate(order.due_at ?? "");
    setPaymentDate(order.invoice_date ?? new Date().toISOString().slice(0, 10));
    setInvoiceNote(order.notes ?? "");
    setAddedPartyBalance(0);
    setError("");
    // مبلغ هدف جدید از قبل ثبت می‌شود تا effect توزیع اختلاف، ردیف‌های فاکتور را به‌هم نریزد
    previousPaymentTargetRef.current = computePosCartTotals(nextCart, nextRows, 0).final;
  }, [editingQuery.data, editingOrderId]);

  // جستجوی طرف حساب در فهرست تامین‌کنندگان
  const partyQuery = party.name.trim();
  const filteredParties = useMemo(() => {
    const list = parties as AdminParty[];
    if (!partyQuery) return list.slice(0, 8);
    return list
      .filter((item) => {
        const label = `${item.name ?? ""} ${item.national_id ?? ""} ${item.economic_code ?? ""}`;
        return label.includes(partyQuery) || (item.mobile ?? "").includes(partyQuery);
      })
      .slice(0, 8);
  }, [parties, partyQuery]);

  // ── درج خودکار اطلاعات طرف حساب از روی موبایل / کد ملی / کد اقتصادی ──
  const lastPartyMatchRef = useRef("");
  // ارقام فارسی/عربی هم به لاتین تبدیل می‌شوند؛ وگرنه تطبیق با مقدار ذخیره‌شده شکست می‌خورد
  const digitsOnly = (value?: string | null) => normalizeAmountDigits(value ?? "").replace(/\D/g, "");
  const findPartyByContact = (values: {
    phone?: string;
    nationalCode?: string;
    economicCode?: string;
  }): { item: PartyOption; by: "phone" | "nationalCode" | "economicCode" } | null => {
    const list = parties as AdminParty[];
    const phone = digitsOnly(values.phone);
    const nationalCode = digitsOnly(values.nationalCode);
    const economicCode = digitsOnly(values.economicCode);
    if (phone.length === 11) {
      const item = list.find((row) =>
        [row.mobile, row.business_phone].some((p) => p && digitsOnly(p) === phone)
      );
      if (item) return { item, by: "phone" };
    }
    if (nationalCode.length === 10) {
      const item = list.find((row) => row.national_id && digitsOnly(row.national_id) === nationalCode);
      if (item) return { item, by: "nationalCode" };
    }
    if (economicCode.length >= 6) {
      const item = list.find((row) => row.economic_code && digitsOnly(row.economic_code) === economicCode);
      if (item) return { item, by: "economicCode" };
    }
    return null;
  };

  /** درج اطلاعات طرف حساب؛ فیلدی که کاربر در آن تایپ می‌کند دست نمی‌خورد */
  const fillFromParty = (
    item: PartyOption,
    keep: { phone?: boolean; nationalCode?: boolean; economicCode?: boolean } = {}
  ) => {
    const name = item.name || `#${item.id}`;
    // بدهی طرف حساب قبلی از مبلغ پرداختی برداشته می‌شود
    dropAddedPartyBalance();
    setPartyId(item.id);
    setParty((prev) => ({
      name,
      phone: keep.phone ? prev.phone : item.mobile ?? item.business_phone ?? "",
      nationalCode: keep.nationalCode ? prev.nationalCode : item.national_id ?? "",
    }));
    setEconomicCode((prev) => (keep.economicCode ? prev : item.economic_code ?? ""));
    setPartyOpen(false);
    toast.success(t("admin.posPhoneMatchedCustomer", { name }));
  };

  /** تغییر شماره تماس/کد ملی از اجزای POS: اگر همکاری با این مشخصات بود، بقیه فیلدها درج می‌شود */
  const handlePartyContactChange = (value: React.SetStateAction<PosCustomer>) => {
    const next = typeof value === "function" ? value(party) : value;
    setParty(next);
    const match = findPartyByContact({ phone: next.phone, nationalCode: next.nationalCode });
    if (!match) {
      lastPartyMatchRef.current = "";
      return;
    }
    const key = `${match.by}:${match.item.id}`;
    if (lastPartyMatchRef.current === key) return;
    lastPartyMatchRef.current = key;
    fillFromParty(match.item, {
      phone: match.by === "phone",
      nationalCode: match.by === "nationalCode",
    });
  };

  const pickParty = (item: PartyOption) => {
    dropAddedPartyBalance();
    setPartyId(item.id);
    setParty({
      name: item.name || `#${item.id}`,
      phone: item.mobile ?? item.business_phone ?? "",
      nationalCode: item.national_id ?? "",
    });
    setEconomicCode(item.economic_code ?? "");
    setPartyOpen(false);
    setActivePartyIndex(-1);
  };

  // ── ناوبری dropdown طرف حساب با کیبورد (مثل فرم فروش حضوری) ──
  // ردیف «طرف حساب جدید» آخرین گزینه است و فقط وقتی نامی در لیست پیدا نشود نمایش داده می‌شود.
  const partyCreateVisible = partyQuery !== "" && filteredParties.length === 0;
  const partyOptionCount = filteredParties.length + (partyCreateVisible ? 1 : 0);
  const openPartyCreate = () => {
    setPartyModal({ open: true, party: null, initialName: party.name.trim() });
    setPartyOpen(false);
    setActivePartyIndex(-1);
  };
  const handlePartyNameKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setPartyOpen(true);
      setActivePartyIndex((index) => Math.min(index + 1, Math.max(partyOptionCount - 1, 0)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActivePartyIndex((index) => (index <= 0 ? partyOptionCount - 1 : index - 1));
    } else if (event.key === "Enter") {
      if (partyOpen && partyOptionCount > 0) {
        event.preventDefault();
        const index = activePartyIndex;
        if (index >= 0 && index < filteredParties.length) pickParty(filteredParties[index]);
        else if (partyCreateVisible && index === filteredParties.length) openPartyCreate();
        else if (filteredParties.length > 0) pickParty(filteredParties[0]);
        else if (partyCreateVisible) openPartyCreate();
      } else if (partyCreateVisible) {
        // dropdown بعد از blur بسته شده ولی نام تایپ‌شده در لیست نیست
        event.preventDefault();
        openPartyCreate();
      }
    } else if (event.key === "Escape") {
      setPartyOpen(false);
      setActivePartyIndex(-1);
    }
  };

  // ── عملیات سبد (همان امضای PosCartTable) ──
  const addToCart = (product: PosSearchProduct) => {
    const variation: PosProductVariation | undefined = product.variations[0];
    if (!variation) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.variationId === variation.id);
      if (existing) {
        return prev.map((i) =>
          i.variationId === variation.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          variationId: variation.id,
          productId: product.id,
          name: product.name,
          variationName: variation.name,
          unitLabel: product.unit_label,
          price: variation.price,
          creditPrice: variation.credit_price ?? null,
          maxQty: 100000,
          isCreditSale: false,
          qty: 1,
          discount: 0,
          discountType: "amount",
          unitPrice: variation.price,
        } as PosCartItem,
      ];
    });
    setSearch("");
    setActiveProductIndex(-1);
  };

  useEffect(() => {
    if (!initialProductId) return;
    let cancelled = false;
    fetchPosProduct(initialProductId).then((product) => {
      if (!cancelled && product) addToCart(product);
    });
    return () => {
      cancelled = true;
    };
  }, [initialProductId]);

  /** اسکن بارکد: محصول موجود به سبد، وگرنه فرم ثبت محصول باز می‌شود */
  const handleScan = async (value: string) => {
    setSearch(value);
    setError("");
    try {
      const products = await queryClient.fetchQuery({
        queryKey: queryKeys.admin.posProducts(value),
        queryFn: ({ signal }) => fetchPosProducts(value, signal),
        staleTime: 30_000,
      });
      const product = products.find((item) => item.barcode === value) ?? products[0];
      if (product) {
        addToCart(product);
      } else {
        setProductFormOpen(true);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "محصولی با این بارکد پیدا نشد.");
    }
  };

  const updateItem = (variationId: number, patch: Partial<PosCartItem>) =>
    setCart((prev) => prev.map((i) => (i.variationId === variationId ? { ...i, ...patch } : i)));

  const removeItem = (variationId: number) =>
    setCart((prev) => prev.filter((i) => i.variationId !== variationId));

  const commitQty = (item: PosCartItem) => {
    const draft = qtyDrafts[item.variationId];
    if (draft !== undefined) {
      const qty = Math.max(1, Math.min(item.maxQty, Number(parseUnitPrice(draft)) || 1));
      updateItem(item.variationId, { qty });
    }
    setQtyDrafts((d) => {
      const next = { ...d };
      delete next[item.variationId];
      return next;
    });
  };

  const rowDiscount = (item: PosCartItem) => {
    const gross = item.unitPrice * item.qty;
    return item.discountType === "percent"
      ? Math.round((gross * Math.min(item.discount, 100)) / 100)
      : Math.min(item.discount, gross);
  };

  const resetForm = () => {
    setCart([]);
    setParty({ name: "", phone: "", nationalCode: "" });
    setEconomicCode("");
    setPartyId(null);
    setSaleType("cash");
    setInvoiceNumber("");
    setWarehouseId("");
    setDueDate("");
    setPaymentRows([{ method: "pos", amount: 0, reference: "" }]);
    setAddedPartyBalance(0);
    setDetailsOpen(false);
    setDetailsError("");
    setInvoiceNote("");
    setEditingOrderId(null);
    prefilledOrderRef.current = null;
  };

  /** ردیف‌هایی که پیش از ثبت به اطلاعات تکمیلی نیاز دارند (چک/کارت‌به‌کارت) */
  const detailRows: PurchaseDetailRow[] = paymentRows.flatMap((row, index) =>
    row.method === "cheque" || row.method === "card_to_card"
      ? [
          {
            index,
            method: row.method,
            amount: row.amount || 0,
            date: (index === 0 ? dueDate : row.dueDate) ?? "",
            bankName: row.bankName ?? "",
            sayadId: row.sayadId ?? "",
            serialNumber: row.chequeSerial ?? "",
            cardLast4: row.cardLast4 ?? "",
            reference: row.reference ?? "",
          } as PurchaseDetailRow,
        ]
      : []
  );

  /** اطلاعات تکمیلی ردیف: تاریخ چک همان سررسید ردیف است */
  const updateDetailRow = (
    index: number,
    patch: {
      date?: string;
      bankName?: string;
      sayadId?: string;
      serialNumber?: string;
      cardLast4?: string;
      reference?: string;
    }
  ) => {
    const { date, serialNumber, ...rest } = patch;
    if (date !== undefined) {
      if (index === 0) setDueDate(date);
      else updatePaymentRow(index, { dueDate: date });
    }
    // شماره سری چک در ردیف پرداخت با نام chequeSerial ذخیره می شود
    if (serialNumber !== undefined) updatePaymentRow(index, { chequeSerial: serialNumber });
    if (Object.keys(rest).length > 0) updatePaymentRow(index, rest);
  };

  const createOrder = () => {
    if (partyId === null) return; // submit() قبلاً چک کرده است
    const invoiceType: SaleType = paymentRows.some((row, idx) => rowSaleType(row, idx) === "credit")
      ? "credit"
      : "cash";
    const creditDueDates = paymentRows
      .map((row, idx) => (rowSaleType(row, idx) === "credit" ? (idx === 0 ? dueDate : row.dueDate) : ""))
      .filter((d): d is string => Boolean(d))
      .sort();
    const earliestDueDate = creditDueDates[0];
    const settled = paymentRows.filter((row) => SETTLED_METHODS.has(row.method));
    const paidAmount = settled.reduce((sum, row) => sum + (row.amount || 0), 0);
    const firstMethod = settled[0]?.method;
    const payload: PurchaseOrderPayload = {
      party_id: partyId,
      payment_type: invoiceType,
      ...(paidAmount > 0 && firstMethod
        ? {
            payment_method: firstMethod === "pos" ? "pos" : firstMethod === "card_to_card" ? "card_to_card" : "cash",
            paid_amount: paidAmount,
          }
        : {}),
      ...(invoiceNumber.trim() ? { invoice_number: invoiceNumber.trim() } : {}),
      ...(warehouseId ? { warehouse_id: Number(warehouseId) } : {}),
      // تاریخ فاکتور: نقدی = تاریخ پرداخت، اعتباری = امروز (فیلد جداگانه‌ای در فرم نیست)
      invoice_date: invoiceType === "cash" ? paymentDate : todayTehran,
      // ردیف‌های پرداخت جداگانه (نوع خرید و سررسید هر ردیف در purchase_payments ذخیره می‌شود)
      ...(invoiceNote.trim() ? { notes: invoiceNote.trim() } : {}),
      payments: paymentRows.map((row, idx) => {
        const rowType = rowSaleType(row, idx);
        const rowDue = idx === 0 ? dueDate : row.dueDate;
        return {
          // فرم خرید فقط روش‌های pos/cash/card_to_card/credit/cheque را می‌سازد
          method: row.method as "cash" | "pos" | "card_to_card" | "cheque" | "credit",
          amount: row.amount || 0,
          payment_type: rowType,
          ...(rowType === "credit" && rowDue ? { due_at: rowDue } : {}),
          ...(row.reference ? { reference: row.reference } : {}),
          // نام بانک برای چک و کارت به کارت؛ صیاد و شماره سری فقط برای چک (تاریخ چک همان due_at است)
          ...((row.method === "cheque" || row.method === "card_to_card") && row.bankName?.trim()
            ? { bank_name: row.bankName.trim() }
            : {}),
          ...(row.method === "cheque" && row.sayadId?.trim()
            ? { sayad_id: row.sayadId.trim() }
            : {}),
          ...(row.method === "cheque" && row.chequeSerial?.trim()
            ? { serial_number: row.chequeSerial.trim() }
            : {}),
          ...(row.method === "card_to_card" && row.cardLast4?.trim()
            ? { card_last4: row.cardLast4.trim() }
            : {}),
        };
      }),
      ...(invoiceType === "credit" && earliestDueDate ? { due_at: earliestDueDate } : {}),
      // فیلدهایی که فرم ویرایش ندارد از فاکتور فعلی نگه داشته می‌شوند تا با ذخیره صفر نشوند
      ...(editingOrderId !== null && editingQuery.data
        ? {
            expected_at: editingQuery.data.expected_at ?? undefined,
            waybill_number: editingQuery.data.waybill_number ?? undefined,
            vehicle_plate: editingQuery.data.vehicle_plate ?? undefined,
            discount_amount: editingQuery.data.discount_amount,
            shipping_amount: editingQuery.data.shipping_amount,
            tax_amount: editingQuery.data.tax_amount,
          }
        : {}),
      items: cart.map((i) => ({
        product_variation_id: i.variationId,
        quantity: i.qty,
        unit_cost: i.unitPrice,
        discount_amount: rowDiscount(i),
      })),
    };
    const onError = (e: Error) => {
      setError(e.message);
      setDetailsError(e.message);
    };
    if (editingOrderId !== null) {
      // ویرایش پیش‌نویس: رسید انبار و سند دوباره زده نمی‌شوند
      update.mutate(
        { id: editingOrderId, payload },
        {
          onSuccess: () => {
            resetForm();
            toast.success("فاکتور خرید ویرایش شد.");
          },
          onError,
        }
      );
      return;
    }
    create.mutate(
      { ...payload, receive_now: true },
      { onSuccess: () => resetForm(), onError }
    );
  };

  const submit = () => {
    setError("");
    if (!partyId) {
      setError("طرف حساب را انتخاب یا ثبت کنید.");
      return;
    }
    if (cart.length === 0 || cart.some((i) => i.unitPrice <= 0)) {
      setError("حداقل یک قلم با بهای واحد مثبت لازم است.");
      return;
    }
    // چک/کارت‌به‌کارت: اول مودال اطلاعات تکمیلی (بانک، صیاد، پیگیری، یادداشت)
    if (detailRows.length > 0) {
      setDetailsError("");
      setDetailsOpen(true);
      return;
    }
    createOrder();
  };

  /** ثبت از داخل مودال: برای هر چک، تاریخ/بانک/صیاد لازم است */
  const confirmPaymentDetails = () => {
    const missing = detailRows.some(
      (row) =>
        row.method === "cheque" &&
        (!row.date || !(row.bankName ?? "").trim() || !(row.sayadId ?? "").trim())
    );
    if (missing) {
      setDetailsError("برای هر چک، تاریخ چک، نام بانک و شناسه صیاد را وارد کنید.");
      return;
    }
    setDetailsError("");
    createOrder();
  };

  // هم‌ترازی انتهای نتایج جستجو با انتهای بخش پرداخت/جمع‌بندی (همان ترفند فرم فروش حضوری)
  useLayoutEffect(() => {
    const measure = () => {
      const results = resultsRef.current;
      const summary = paymentSummaryRef.current;
      if (typeof window === "undefined") return;
      if (window.innerWidth < 1024) {
        setSearchResultsHeight(null);
        return;
      }
      if (!results || !summary) {
        setSearchResultsHeight((current) => (current === null ? current : null));
        return;
      }
      const resultsRect = results.getBoundingClientRect();
      const summaryRect = summary.getBoundingClientRect();
      const cartRect = cartSectionRef.current?.getBoundingClientRect();
      const anchorBottom =
        summaryRect.height > 0
          ? summaryRect.bottom
          : cartRect && cartRect.height > 0
            ? cartRect.bottom
            : window.innerHeight;
      const nextHeight = anchorBottom - resultsRect.top;
      const viewportFloor = window.innerHeight - resultsRect.top - 8;
      const clampedHeight = Math.max(0, Math.min(nextHeight, viewportFloor));
      setSearchResultsHeight((current) =>
        current !== null && Math.abs(current - clampedHeight) < 1 ? current : clampedHeight
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (paymentSummaryRef.current) observer.observe(paymentSummaryRef.current);
    if (cartSectionRef.current) observer.observe(cartSectionRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [searchResults.length, productSearch.isFetching, search]);

  // به والد بگو فرم محصول باز است تا کارت/بوردر بیرونی حذف شود
  useEffect(() => {
    onProductFormOpenChange?.(productFormOpen);
  }, [productFormOpen, onProductFormOpenChange]);

  // ── فرم ثبت محصول (وقتی بارکد اسکن‌شده در محصولات نبود) ──
  if (productFormOpen) {
    return (
      <div key="product-form" className={`${PANEL_FILL_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} admin-panel-fade-in`}>
        <AdminProductCreatePanel onBack={() => setProductFormOpen(false)} />
      </div>
    );
  }

  // ── فرم ثبت/ویرایش طرف حساب (صفحه کامل، نه مودال) ──
  if (partyModal.open) {
    return (
      <div key="party-form" className={`${PANEL_FILL_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} admin-panel-fade-in`}>
        <PartyFormPanel
          key={partyModal.party?.id ?? "new"}
          party={partyModal.party}
          initialName={partyModal.initialName}
          extended
          showCancel={false}
          submitLabel={
            partyModal.party
              ? "ذخیره تغییرات و ادامه ثبت فاکتور خرید"
              : "ثبت طرف حساب و ادامه ثبت فاکتور خرید"
          }
          onClose={() => setPartyModal((prev) => ({ ...prev, open: false }))}
          onSaved={(saved) => pickParty(saved)}
        />
      </div>
    );
  }

  return (
    <div key="invoice-main" className={`${PANEL_FILL_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} admin-panel-fade-in relative max-lg:z-0`}>
      {/* ── ردیف واحد: شماره فاکتور + طرف حساب + تماس + کد ملی + کد اقتصادی + فاکتورهای امروز ── */}
      <div className="grid shrink-0 grid-cols-1 items-stretch gap-2 max-lg:grid-cols-3 lg:grid-cols-[4.75rem_minmax(0,16rem)_minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,1fr)_minmax(6.25rem,0.9fr)_auto] lg:gap-1.5">
        <Input
          id="purchase-invoice-number"
          label="شماره فاکتور"
          dir="ltr"
          inputMode="numeric"
          value={invoiceNumber}
          onChange={(e) => setInvoiceNumber(e.target.value)}
        />

        <div className="relative z-[60] max-lg:col-span-2">
          <div className="flex items-end gap-1">
            <div className="relative min-w-0 flex-1">
              <Input
                id="purchase-party-name"
                label="طرف حساب"
                value={party.name}
                dir="rtl"
                enterAdvancesFocus={false}
                trailingSlot={
                  <button
                    type="button"
                    aria-label="طرف حساب"
                    aria-expanded={partyOpen}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setPartyOpen((open) => !open)}
                    className="me-[-5px] flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                  >
                    <Icon
                      name="chevron-down"
                      className={`h-4 w-4 transition-transform ${partyOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                }
                onFocus={() => setPartyOpen(true)}
                onBlur={() => setTimeout(() => setPartyOpen(false), 120)}
                onKeyDown={handlePartyNameKeyDown}
                onChange={(e) => {
                  const name = e.target.value;
                  setActivePartyIndex(-1);
                  // با پاک شدن کامل نام، مشخصات طرف حساب قبلی هم پاک می‌شود
                  setParty((pr) =>
                    name.trim() === ""
                      ? { ...pr, name, phone: "", nationalCode: "" }
                      : { ...pr, name },
                  );
                  if (name.trim() === "") setEconomicCode("");
                  dropAddedPartyBalance();
                  setPartyId(null);
                  setPartyOpen(true);
                }}
              />
              {partyOpen && (
                <div className="scrollbar-ghost absolute inset-x-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-zinc-900">
                  {filteredParties.length > 0 ? (
                    filteredParties.map((item, index) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActivePartyIndex(index)}
                        onClick={() => pickParty(item)}
                        className={`flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-start transition hover:bg-gray-50 dark:hover:bg-white/5 ${
                          index === activePartyIndex ? "bg-gray-50 dark:bg-white/5" : ""
                        }`}
                      >
                        <span className="font-dana-medium text-sm text-zinc-800 dark:text-white">
                          {item.name || `#${item.id}`}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {[item.mobile, item.business_phone].filter(Boolean).join(" · ")}
                        </span>
                      </button>
                    ))
                  ) : partyQuery ? (
                    <p className="whitespace-nowrap px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                      طرف حسابی با این نام پیدا نشد.
                    </p>
                  ) : null}
                  {partyCreateVisible ? (
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActivePartyIndex(filteredParties.length)}
                      onClick={openPartyCreate}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-orange-500 transition hover:bg-orange-50 dark:text-orange-300 dark:hover:bg-orange-500/10 ${
                        activePartyIndex === filteredParties.length
                          ? "bg-orange-50 dark:bg-orange-500/10"
                          : ""
                      }`}
                    >
                      <Icon name="plus" className="h-4 w-4 shrink-0" />
                      <span className="whitespace-nowrap font-dana-medium text-sm">
                        طرف حساب جدید
                      </span>
                    </button>
                  ) : null}
                </div>
              )}
            </div>
            {partyId !== null ? (
              <button
                type="button"
                title="ویرایش اطلاعات طرف حساب"
                aria-label="ویرایش اطلاعات طرف حساب"
                onClick={() =>
                  setPartyModal({ open: true, party: parties.find((row) => row.id === partyId) ?? null })
                }
                className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
              >
                <Icon name="pencil-square" className="h-5 w-5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                title="ثبت طرف حساب جدید"
                aria-label="ثبت طرف حساب جدید"
                onClick={() =>
                  setPartyModal({ open: true, party: null, initialName: party.name.trim() })
                }
                className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
              >
                <Icon name="user-plus" className="h-5 w-5 shrink-0" />
              </button>
            )}
          </div>
        </div>

        <PosCustomerPhoneField
          customer={party}
          hidePlaceholder
          densePadding
          phoneEditable
          issueInvoice={false}
          isMobileViewport={isMobileViewport}
          locale={locale}
          setCustomer={handlePartyContactChange}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              searchInputRef.current?.focus();
            }
          }}
          onBlur={() => undefined}
          t={t}
        />

        <PosNationalCodeInput
          id="purchase-party-national-code"
          customer={party}
          isMobileViewport={isMobileViewport}
          locale={locale}
          searchInputRef={searchInputRef}
          setCustomer={handlePartyContactChange}
          t={t}
        />

        <Input
          id="purchase-party-economic-code"
          label="کد اقتصادی"
          dir="ltr"
          inputMode="numeric"
          // پدینگ افقی کمتر تا ۱۴ رقم کد اقتصادی کامل دیده شود
          className="px-2.5!"
          // در زبان فارسی با ارقام فارسی نمایش داده می‌شود؛ مقدار state همیشه لاتین است
          value={ensureDigitsForLocale(economicCode, locale)}
          onChange={(e) => {
            const value = normalizeAmountDigits(e.target.value).replace(/\D/g, "");
            setEconomicCode(value);
            const match = findPartyByContact({ economicCode: value });
            if (match && match.by === "economicCode") {
              const key = `economicCode:${match.item.id}`;
              if (lastPartyMatchRef.current !== key) {
                lastPartyMatchRef.current = key;
                fillFromParty(match.item, { economicCode: true });
              }
            }
          }}
        />

        {/* انبار مقصد */}
        <div className="relative min-w-0 space-y-1.5 max-lg:col-span-3">
          <label
            htmlFor="purchase-destination-warehouse"
            className="block shrink-0 text-start font-dana-medium text-sm text-zinc-700 dark:text-white"
          >
            انبار مقصد
          </label>
          <SelectMenu
            id="purchase-destination-warehouse"
            value={warehouseId}
            options={warehouseOptions}
            onChange={setWarehouseId}
            ariaLabel="انبار مقصد"
            placeholder="انتخاب انبار"
            className="h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/20 dark:bg-zinc-800 dark:text-white"
          />
        </div>

        <PosInvoicesTabButton
          count={todayPurchaseInvoices.length}
          locale={locale}
          onOpen={() => setShowInvoicesForm(true)}
          t={t}
        />
      </div>

      {/* ── ناحیه میانی: جستجو + سبد ── */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 max-lg:overflow-y-auto">
        <div className="grid shrink-0 grid-cols-1 items-start gap-2 max-lg:grid-cols-3 lg:grid-cols-[0.85fr_1.5fr_0.85fr_0.85fr_0.85fr_auto]">
          <div
            ref={searchBoxRef}
            className="relative z-50 min-w-0 max-lg:col-span-2 lg:col-span-5"
            onFocusCapture={() => setSearchResultsOpen(true)}
          >
            <AdminPanelSearchBar
              value={search}
              onChange={(value) => {
                setSearch(value);
                setActiveProductIndex(-1);
                setSearchResultsOpen(value.trim().length > 0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && searchResults.length > 0) {
                  e.preventDefault();
                  setActiveProductIndex((i) => Math.min(i + 1, searchResults.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveProductIndex((i) => Math.max(i - 1, 0));
                } else if (e.key === "Enter" && activeProductIndex >= 0) {
                  e.preventDefault();
                  const product = searchResults[activeProductIndex];
                  if (product) addToCart(product);
                }
              }}
              inputRef={searchInputRef}
              placeholder={t("admin.posSearchPlaceholder")}
              inputClassName="font-dana"
              endAction={
                <AdminBarcodeScanButton
                  size="md"
                  onScan={handleScan}
                  className="pointer-events-auto"
                />
              }
            />
            <PosSearchResults
              search={search}
              searching={searchResultsOpen && productSearch.isFetching}
              results={searchResults}
              displayedResults={searchResultsOpen && search.trim() ? searchResults : []}
              resultsRef={resultsRef}
              viewportRef={resultsViewportRef}
              height={searchResultsHeight}
              activeIndex={activeProductIndex}
              onActiveIndexChange={setActiveProductIndex}
              onAddToCart={addToCart}
              t={t}
              formatMoney={formatMoney}
            />
            </div>
<div className="flex max-lg:justify-self-end lg:justify-end">
            <button
              type="button"
              title="ثبت محصول جدید"
              aria-label="ثبت محصول جدید"
              onClick={() => setProductFormOpen(true)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-100 p-0 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7 shrink-0"
                aria-hidden="true"
              >
                <path d="M12 22V12" />
                <path d="M16 17h6" />
                <path d="M19 14v6" />
                <path d="M21 10.535V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.675-.955" />
                <path d="M3.29 7 12 12l8.71-5" />
                <path d="m7.5 4.27 8.997 5.148" />
              </svg>
            </button>
          </div>
        </div>

        {/* ── سبد + پرداخت + جمع‌بندی: یک کارت با بوردر مثل POS ── */}
        <div
          ref={cartSectionRef}
          className="relative flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-100 dark:border-white/10"
        >
          <div className="relative flex min-h-[8rem] flex-1 flex-col lg:min-h-0">
            {cart.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 pt-[41px]">
                <span className="text-center text-sm text-gray-400">{t("admin.posCartEmpty")}</span>
              </div>
            )}
            <PosCartTable
              cart={cart}
              amountDrafts={amountDrafts}
              qtyDrafts={qtyDrafts}
              locale={locale}
              unitLabel={unitLabel}
              t={t}
              formatMoneyNoUnit={formatMoneyNoUnit}
              onOpenProductInfo={() => undefined}
              onUpdateItem={updateItem}
              onQtyInput={(item, input) =>
                setQtyDrafts((d) => ({ ...d, [item.variationId]: applyNumericDigitDisplay(input, locale) }))
              }
              onCommitQty={commitQty}
              onRemoveItem={removeItem}
              onAmountDraft={setAmountDraft}
            />
          </div>

          {/* روش پرداخت + جمع‌بندی — همان چیدمان POS با تقسیم مساوی */}
          <div
            ref={paymentSummaryRef}
            className="grid shrink-0 grid-cols-1 items-stretch gap-2 border-t border-gray-100 px-2 py-2.5 dark:border-white/10 max-lg:border-t-0 md:grid-cols-[5.68fr_1.36fr_2.96fr] md:gap-1.5"
          >
            <div className="min-w-0">
              <PosPaymentsEditor
                amountDrafts={amountDrafts}
                addPaymentRow={addPaymentRow}
                editReason={editReason}
                editReasonSuggestionsOpen={editReasonSuggestionsOpen}
                hasCardToCardPayment={paymentRows.some((row) => row.method === "card_to_card")}
                isEditing={false}
                isMobileViewport={isMobileViewport}
                locale={locale}
                methods={PURCHASE_METHODS[saleType]}
                methodsForRow={(row) => PURCHASE_METHODS[row.saleType ?? saleType]}
                saleTypeColumn={{
                  header: "نوع خرید",
                  cell: (row, idx) => (
                    <SelectMenu
                      value={rowSaleType(row, idx)}
                      options={[
                        { value: "cash", label: "نقدی" },
                        { value: "credit", label: "اعتباری" },
                      ]}
                      onChange={(value) =>
                        idx === 0
                          ? changeSaleType(value as SaleType)
                          : changeRowSaleType(idx, value as SaleType)
                      }
                      ariaLabel="نوع خرید"
                      className="h-[34px] w-full rounded-xl border border-gray-200 bg-white px-1.5 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white max-lg:h-[42px]"
                    />
                  ),
                }}
                paymentMethodDropdownIndex={paymentMethodDropdownIndex}
                paymentRows={paymentRows}
                removePaymentRow={removePaymentRow}
                setAmountDraft={setAmountDraft}
                setEditReason={setEditReason}
                setEditReasonSuggestionsOpen={setEditReasonSuggestionsOpen}
                setPaymentMethodDropdownIndex={setPaymentMethodDropdownIndex}
                showPaymentReference={false}
                t={t}
                unitLabel={unitLabel}
                updatePaymentRow={updatePaymentRow}
                hideReference
                hideTerminalSettings
                hideAmountUnit
                amountLabel={saleType === "credit" ? "مبلغ" : undefined}
                extraColumns={[
                  {
                    // یک ستون تاریخ مشترک: نقدی = تاریخ پرداخت، اعتباری = تاریخ سررسید
                    header: "تاریخ",
                    cell: null,
                    perRow: (row: PaymentRow, idx: number) =>
                      rowSaleType(row, idx) === "credit" ? (
                        <div className="-mt-[4px] [&_button]:mt-0!">
                          <AdminLocaleDateField
                            label=""
                            placeholder="تاریخ سررسید"
                            value={idx === 0 ? dueDate : (row.dueDate ?? "")}
                            onChange={(value) =>
                              idx === 0 ? setDueDate(value) : updatePaymentRow(idx, { dueDate: value })
                            }
                            minDate={new Date().toISOString().slice(0, 10)}
                            compact
                            contentCenter
                            trailingIcon="calendar"
                            sizeClassName="min-h-[34px] rounded-xl px-2 text-sm pe-7 max-lg:min-h-[42px]"
                          />
                        </div>
                      ) : (
                        <div className="-mt-[4px] [&_button]:mt-0!">
                          <AdminLocaleDateField
                            label=""
                            placeholder="تاریخ پرداخت"
                            value={paymentDate}
                            onChange={setPaymentDate}
                            compact
                            contentCenter
                            trailingIcon="calendar"
                            sizeClassName="min-h-[34px] rounded-xl px-2 text-sm pe-7 max-lg:min-h-[42px]"
                          />
                        </div>
                      ),
                  },
                ]}
              />
            </div>
            <div className="relative min-w-0 border-t border-gray-100 pt-2 dark:border-white/10 max-lg:border-t-0 max-lg:pt-0 md:border-s md:border-t-0 md:ps-2.5 md:pe-1 md:pt-0">
              <span className="mb-1 block whitespace-nowrap text-center text-sm font-dana-medium text-zinc-700 dark:text-white">
                بدهی قبلی
              </span>
              <Input
                id="purchase-party-balance"
                label="بدهی قبلی"
                hideLabel
                dir="ltr"
                readOnly
                tabIndex={-1}
                onFocus={(event) => event.currentTarget.blur()}
                contentCenter
                inputClassName="h-[34px] cursor-pointer select-none py-1.5 text-center text-lg caret-transparent max-lg:h-[42px] max-lg:text-lg"
                value={
                  partyId === null || balanceQuery.isLoading
                    ? ""
                    : formatMoneyNoUnit(Math.max(0, partyBalance - addedPartyBalance))
                }
                onClick={togglePartyBalance}
                title={
                  partyId !== null && partyBalance > 0
                    ? addedPartyBalance > 0
                      ? "حذف بدهی قبلی از مبلغ پرداختی"
                      : "افزودن بدهی قبلی به مبلغ پرداختی"
                    : undefined
                }
                className={
                  addedPartyBalance > 0
                    ? "cursor-pointer !text-emerald-600 dark:!text-emerald-400"
                    : partyId !== null && partyBalance > 0
                      ? "cursor-pointer !text-amber-600 dark:!text-amber-400"
                      : ""
                }
              />
              {partyId !== null && balanceQuery.isLoading && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[34px] items-center justify-center max-lg:h-[42px]"
                >
                  <AdminLoadingState
                    variant="dots"
                    dotsSize="medium"
                    className="min-h-0! w-auto"
                  />
                </span>
              )}
            </div>
            <div className="min-w-0 border-t border-gray-100 pt-2 dark:border-white/10 max-lg:border-t-0 max-lg:pt-0 md:border-s md:border-t-0 md:ps-2.5 md:pt-0">
              <div className="whitespace-nowrap">
              <PosSummaryInner
                  canInjectFinalAmount={false}
                  cartTotals={cartTotals}
                  formatMoney={formatMoney}
                  injectFinalAmount={() => undefined}
                  injectPayoutAmount={() => undefined}
                  isEditing={false}
                  isPayoutMode={false}
                  isProforma={false}
                  locale={locale}
                  originalPaid={0}
                  overpayAmount={0}
                  paymentTarget={paymentTarget}
                  t={t}
                />
              </div>
              </div>
            </div>
          </div>
        </div>

      {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

      {editingOrderId !== null && (
        <p className="shrink-0 text-xs font-dana text-amber-600">
          در حال ویرایش {editingQuery.data?.purchase_number ?? "فاکتور"} — با ذخیره، اقلام و ردیف‌های پرداخت قبلی جایگزین می‌شوند.
        </p>
      )}

      {/* ── دکمه ثبت ── */}
      <div className="shrink-0">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={create.isPending || update.isPending || cart.length === 0}
            onClick={submit}
            className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap`}
          >
            {create.isPending || update.isPending ? (
              "در حال ثبت…"
            ) : (
              <>
                {editingOrderId !== null ? "ذخیره تغییرات" : "ثبت فاکتور خرید"}
                <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-[18px] w-[21px] shrink-0" />
              </>
            )}
          </button>
          <button
            type="button"
            disabled={create.isPending || update.isPending}
            onClick={() => {
              resetForm();
              onCancel?.();
            }}
            className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
          >
            {t("common.cancel")}
          </button>
        </div>
      </div>

      <PurchasePaymentDetailsModal
        open={detailsOpen}
        rows={detailRows}
        onChange={updateDetailRow}
        note={invoiceNote}
        onNoteChange={setInvoiceNote}
        error={detailsError}
        submitting={create.isPending || update.isPending}
        onConfirm={confirmPaymentDetails}
        onClose={() => setDetailsOpen(false)}
        formatMoney={formatMoney}
      />

      <PurchaseInvoicesModal
        open={showInvoicesForm}
        onClose={() => setShowInvoicesForm(false)}
        search={invoicesSearch}
        onSearchChange={setInvoicesSearch}
        invoices={filteredPurchaseInvoices}
        t={t}
        formatMoney={formatMoney}
        formatDateTime={formatDateTime}
        onView={(order) => setViewOrderId(order.id)}
        onEdit={(order) => startEditOrder(order.id)}
        onPrint={(order) => startPrintOrder(order.id)}
      />

      <PurchaseInvoiceDetailModal
        orderId={viewOrderId}
        autoPrint={autoPrint}
        onClose={() => {
          setViewOrderId(null);
          setAutoPrint(false);
        }}
        onEdit={(order) => startEditOrder(order.id)}
        formatMoney={formatMoney}
        formatDateTime={formatDateTime}
      />
    </div>
  );
}
