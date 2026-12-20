import type { PosCartItem, PosSearchProduct } from "@/types/pos";
import type { PosCustomerSearchResult } from "@/hooks/queries/use-pos";
import { normalizeAmountDigits } from "@/lib/i18n/format";
import type { PaymentRow, TodayInvoiceRow } from "./pos-types";

/**
 * سلکتورهای خالص پنل POS.
 *
 * منطق محاسباتی از AdminPosPanel جدا شده تا مستقل تست شود؛ خود پنل فقط
 * این توابع را داخل useMemo صدا می‌زند و رفتارش تغییری نکرده است.
 */

export interface PosCartTotals {
  subtotal: number;
  discount: number;
  taxRate: number;
  tax: number;
  final: number;
  payable: number;
  paid: number;
  due: number;
}

/**
 * جمع‌های سبد: تخفیف هر ردیف (درصدی با سقف ۱۰۰٪ یا مبلغی با سقف جمع ردیف)،
 * مالیات روی مبلغ پس از تخفیف، مبلغ نهایی و رند شدهٔ قابل پرداخت به هزارگان.
 * فرمول نهایی عمداً همان PosOrderService بک‌اند است: round(taxable + tax).
 */
export function computePosCartTotals(
  cart: PosCartItem[],
  paymentRows: PaymentRow[],
  taxRateLive: number | null | undefined
): PosCartTotals {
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
  const taxRate = taxRateLive ?? 0; // با نرخ واقعی بک‌اند — نه صفر
  const tax = Math.round((taxable * taxRate) / 100);
  const final = Math.round(taxable + (taxable * taxRate) / 100);
  const paid = paymentRows.reduce((sum, p) => sum + (p.amount || 0), 0);
  const payable = Math.round(final / 1000) * 1000;
  return { subtotal, discount, taxRate, tax, final, payable, paid, due: Math.max(payable - paid, 0) };
}

/**
 * نتایج جستجوی محصول: تا وقتی نتیجه تازه است همان لیست سرور برگردانده می‌شود؛
 * در فاصله debounce/درخواست جدید، فیلتر محلی روی آخرین نتیجه کاربر را معطل نمی‌گذارد.
 */
export function filterPosSearchResults(
  search: string,
  results: PosSearchProduct[],
  state: { searching: boolean; debouncing: boolean }
): PosSearchProduct[] {
  if (!search.trim()) return [];
  if (!state.searching && !state.debouncing) return results;
  const normalizedQuery = search.trim().toLowerCase();
  return results.filter((product) =>
    [product.name, product.barcode, ...product.variations.map((v) => v.sku)]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(normalizedQuery))
  );
}

/**
 * نتایج dropdown مشتری: مشتری انتخاب‌شده حتی وقتی در نتایج تازه نیست نمایش داده
 * می‌شود، و فیلتر با نرمال‌سازی ی/ک عربی انجام می‌شود.
 */
export function filterPosCustomerResults(input: {
  walkInCustomer: boolean;
  query: string;
  results: PosCustomerSearchResult[];
  selectedCustomerId: number | null;
  selectedCustomer: PosCustomerSearchResult | null;
}): PosCustomerSearchResult[] {
  if (input.walkInCustomer) return [];
  const query = input.query
    .trim()
    .toLocaleLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
  const results =
    input.selectedCustomerId !== null &&
    input.selectedCustomer?.id === input.selectedCustomerId &&
    !input.results.some((candidate) => candidate.id === input.selectedCustomerId)
      ? [...input.results, input.selectedCustomer]
      : input.results;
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
}

/**
 * فیلتر فاکتورهای امروز: شماره فاکتور/نام مشتری متنی و موبایل با نرمال‌سازی ارقام
 * (فارسی و عربی) مقایسه می‌شود؛ پیش‌فاکتور موبایل ندارد.
 */
export function filterTodayInvoices(
  invoices: TodayInvoiceRow[],
  search: string
): TodayInvoiceRow[] {
  const query = search.trim().toLocaleLowerCase();
  const normalizedPhoneQuery = normalizeAmountDigits(search).replace(/\D/g, "");
  if (!query) return invoices;
  return invoices.filter((order) => {
    const name = order.kind === "proforma" ? order.buyer_name : order.sold_to?.name;
    const textFields = [order.order_number, name]
      .filter(Boolean)
      .some((value) => String(value).toLocaleLowerCase().includes(query));
    const phone =
      order.kind === "proforma"
        ? ""
        : normalizeAmountDigits(order.sold_to?.phone ?? "").replace(/\D/g, "");
    return textFields || (normalizedPhoneQuery.length > 0 && phone.includes(normalizedPhoneQuery));
  });
}

export interface PaymentRowUpdateContext {
  isPayoutMode: boolean;
  overpayAmount: number;
  paymentTarget: number;
  autoRemainderPaymentIndex: number | null;
  showMobileSubmitModal: boolean;
}

export interface PaymentRowUpdateResult {
  rows: PaymentRow[];
  /** در مودال موبایل ردیف نقدی تازه ساخته شد — نمایش پیام ناسازگاری (با throttle) */
  pushedCashRow: boolean;
}

/**
 * ویرایش یک ردیف پرداخت با حفظ تعادل مجموع:
 * - ردیف‌های بعد از اول: مبلغ انتخابی سقف می‌خورد و مابه‌التفاوت روی ردیف اول می‌نشیند
 * - در حالت پرداخت به مشتری، ویرایش ردیف اول ردیف متعادل‌کننده (last یا auto) را تنظیم می‌کند
 * - در مودال موبایل، ویرایش ردیف اول ردیف نقدی را با مابه‌التفاوت به‌روز/درج/صفر می‌کند
 */
export function applyPaymentRowUpdate(
  rows: PaymentRow[],
  idx: number,
  patch: Partial<PaymentRow>,
  ctx: PaymentRowUpdateContext
): PaymentRowUpdateResult {
  const next = rows.map((row, i) => (i === idx ? { ...row, ...patch } : row));
  let pushedCashRow = false;

  if (idx > 0 && patch.amount !== undefined) {
    const totalDue = ctx.isPayoutMode ? ctx.overpayAmount : ctx.paymentTarget;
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
  } else if (idx === 0 && ctx.isPayoutMode && patch.amount !== undefined && next.length > 1) {
    const totalDue = ctx.overpayAmount;
    const balancingIndex =
      ctx.autoRemainderPaymentIndex !== null && ctx.autoRemainderPaymentIndex > 0
        ? ctx.autoRemainderPaymentIndex
        : next.length - 1;
    const otherPayments = next.reduce(
      (sum, row, i) => (i === 0 || i === balancingIndex ? sum : sum + row.amount),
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
  // مابه‌التفاوت درج/به‌روز می‌شود و اگر مبلغ به سقف رسید، ردیف نقدی صفر می‌شود
  if (idx === 0 && ctx.showMobileSubmitModal && patch.amount !== undefined) {
    const edited = Math.max(0, Math.round(patch.amount ?? 0));
    const targetAmount = ctx.isPayoutMode ? ctx.overpayAmount : ctx.paymentTarget;
    const remainder = Math.round(targetAmount - edited);
    const cashIdx = next.findIndex((row, i) => i > 0 && row.method === "cash");
    if (remainder > 0) {
      if (cashIdx >= 0) {
        next[cashIdx] = { ...next[cashIdx], amount: remainder };
      } else {
        next.push({ method: "cash", amount: remainder, reference: "" });
        pushedCashRow = true;
      }
    } else if (cashIdx >= 0) {
      next[cashIdx] = { ...next[cashIdx], amount: 0 };
    }
  }

  return { rows: next, pushedCashRow };
}

/**
 * توزیع اختلاف مبلغ هدف روی ردیف‌های پرداخت: اول ردیف اول، و اگر مبلغش صفر شد
 * بقیهٔ اختلاف به ردیف بعدی. مبلغ دستی کاربر پاک نمی‌شود، فقط جابه‌جا می‌شود.
 */
export function applyTargetDelta(rows: PaymentRow[], delta: number): PaymentRow[] {
  if (delta === 0) return rows;
  let remaining = delta;
  return rows.map((row) => {
    if (remaining === 0) return row;
    const amount = row.amount || 0;
    const next = Math.max(0, amount + remaining);
    remaining -= next - amount;
    return { ...row, amount: next };
  });
}

/** ردیف پرداخت جدید با مبلغ باقی‌مانده تا هدف */
export function appendPaymentRow(rows: PaymentRow[], targetAmount: number): PaymentRow[] {
  const paid = rows.reduce((sum, row) => sum + (row.amount || 0), 0);
  const remainder = Math.max(0, Math.round(targetAmount - paid));
  return [...rows, { method: "cash", amount: remainder, reference: "" }];
}

/** حذف ردیف؛ مبلغ حذف‌شده به ردیف قبلی برمی‌گردد (آخرین ردیف حذف نمی‌شود) */
export function removePaymentRowAt(rows: PaymentRow[], idx: number): PaymentRow[] {
  if (rows.length <= 1) return rows;
  const removed = rows[idx];
  const next = rows.filter((_, i) => i !== idx);
  const target = idx > 0 ? idx - 1 : 0;
  if (removed && removed.amount > 0 && next[target]) {
    next[target] = { ...next[target], amount: next[target].amount + removed.amount };
  }
  return next;
}
