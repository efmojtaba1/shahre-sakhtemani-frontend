import type {
  PosCartItem,
  PosOrder,
  PosPaymentMethod,
} from "@/types/pos";
import type { PosProformaRow } from "@/hooks/queries/use-pos";

/**
 * روش‌های پرداخت قابل انتخاب در صندوق فروش
 */
export const PAYMENT_METHODS: { value: PosPaymentMethod; labelKey: string }[] = [
  // کارتخوان اولین گزینه است (پیش‌فرض انتخاب‌شده در فرم فروش حضوری)
  { value: "pos", labelKey: "admin.posMethodPos" },
  { value: "cash", labelKey: "admin.posMethodCash" },
  { value: "card_to_card", labelKey: "admin.posMethodCardToCard" },
  { value: "wallet", labelKey: "admin.posMethodWallet" },
];

export interface PaymentRow {
  method: PosPaymentMethod;
  amount: number;
  reference: string;
  /** نوع خرید همین ردیف (فاکتور خرید): ممکن است یک فاکتور بخشی نقدی و بخشی اعتباری باشد */
  saleType?: "cash" | "credit";
  /** تاریخ سررسید همین ردیف برای پرداخت‌های اعتباری */
  dueDate?: string;
  /** نام بانک چک (فاکتور خرید) */
  bankName?: string;
  /** شناسه صیاد چک (فاکتور خرید) */
  sayadId?: string;
  /** شماره سری چک (فاکتور خرید) */
  chequeSerial?: string;
  /** ۴ رقم آخر کارت مبدأ (کارت به کارت) */
  cardLast4?: string;
}

/** ردیف لیست «فاکتورهای امروز» — فاکتور حضوری یا پیش‌فاکتور (تشخیص با kind) */
export type TodayInvoiceRow = (PosOrder & { kind?: undefined }) | PosProformaRow;

/** کلید پیش‌نویس فرم POS در localStorage — خروج از صفحه و بازگشت، داده‌ها را نگه می‌دارد */
export const POS_DRAFT_KEY = "shahre_sk_pos_draft";

export interface PosDraft {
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
export function loadPosDraft(): PosDraft | null {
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
export function generatePayoutReference(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
