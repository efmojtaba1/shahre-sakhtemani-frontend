/**
 * انواع ماژول فروش حضوری (POS) — متناظر با PosSearchResource / PosOrderResource بک‌اند
 */

export interface PosProductVariation {
  id: number;
  sku: string;
  name: string;
  price: number;
  final_price: number;
  credit_price: number | null;
  quantity: number;
  is_active: boolean;
  has_discount: boolean;
  /** قیمت‌های آماری برای نمایش در مودال — ممکن است از BE محاسبه نشده باشند (fallback -1) */
  last_sold_price?: number | null;
  max_sale_price?: number | null;
}

export interface PosSearchProduct {
  id: number;
  name: string;
  slug: string;
  barcode: string | null;
  main_image: string | null;
  unit_label: string | null;
  is_credit_sale: boolean;
  category_name: string | null;
  supplier_name: string | null;
  /** آمار قیمت فروش واقعی از اقلام سفارش‌های لغو‌نشده — null یعنی فروشی ثبت نشده */
  min_sold_price?: number | null;
  max_sold_price?: number | null;
  last_sold_price?: number | null;
  variations: PosProductVariation[];
}

export type PosPaymentMethod =
  | "online"
  | "wallet"
  | "card_to_card"
  | "cod"
  | "cash"
  | "pos"
  | "credit"
  | "cheque";

export interface PosPaymentInput {
  method: PosPaymentMethod;
  amount: number;
  reference?: string;
}

export interface PosCartItem {
  variationId: number;
  productId: number;
  name: string;
  variationName: string;
  unitLabel: string | null;
  price: number;
  creditPrice: number | null;
  maxQty: number;
  isCreditSale: boolean;
  qty: number;
  discount: number;
  discountType: "amount" | "percent";
  /**
   * درصد منبع — فیلد مخفی state، در فرم نمایش داده نمی‌شود.
   *
   * فقط با رند شدن مبلغ تخفیف به هزارگان معنا پیدا می‌کند: ۶٫۹۷٪ روی یک ردیف
   * می‌شود ۸۶٬۰۰۰ تومان، و برگشت مبلغ به درصد ۶٫۹۷ را بازتولید نمی‌کند (۶٫۹۶۸۸...).
   * نگه داشتن درصد اصلی اینجا باعث می‌شود با تغییر مجدد نوع تخفیف به درصدی،
   * همان درصد اولیه برگردد و هیچ بازمحاسبه/رندی رخ ندهد.
   *
   * وقتی کاربر خودش مبلغ را دستی عوض کند پاک می‌شود (درصد قبلی دیگر معتبر نیست).
   */
  discountPercent?: number;
  /** قیمت واحد نهایی انتخاب‌شده (دستی یا خودکار) */
  unitPrice: number;
}

export interface PosOrderPayment {
  id: number;
  amount: number;
  method: PosPaymentMethod;
  method_label: string;
  reference_id: string | null;
  created_at: string;
}

export interface PosOrderItem {
  id: number;
  product_id: number;
  variation_id: number;
  product_name: string;
  variation_name: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  total_price: number;
  /** فیلدهای seed برای حالت ویرایش فاکتور در POS (خالی در نسخه‌های قدیمی بک‌اند) */
  stock?: number | null;
  credit_price?: number | null;
  is_credit_sale?: boolean;
  unit_label?: string | null;
}

export interface PosInvoice {
  id: number;
  invoice_number: string;
  serial_number: number;
  buyer_full_name: string;
  buyer_national_code: string;
  buyer_phone: string;
  tax_rate: number;
  tax_amount: number;
  status: string;
  status_label: string;
}

export interface PosOrder {
  id: number;
  user_id: number | null;
  wallet_customer_id: number | null;
  order_number: string;
  barcode: string;
  channel: string;
  channel_label: string;
  status: string;
  status_label: string;
  payment_status: string;
  payment_status_label: string;
  payment_method: string | null;
  payment_method_label: string | null;
  total_items_amount: number;
  total_discount_amount: number;
  total_shipping_amount: number;
  tax_rate: number;
  tax_amount: number;
  final_amount: number;
  paid_amount: number;
  due_amount: number;
  sold_to: {
    name?: string;
    phone?: string;
    national_code?: string;
  } | null;
  receiver_name: string | null;
  receiver_phone: string | null;
  pos_operator: { id: number; name: string } | null;
  created_at: string;
  created_at_jalali: string;
  invoice: PosInvoice | null;
  items: PosOrderItem[];
  payments: PosOrderPayment[];
  /** تعداد بازنگری های فاکتور — مبنای نمایش دکمه تاریخچه اصلاحات */
  revisions_count?: number;
}

export interface PosOrderRevisionSnapshot {
  items: {
    product_variation_id: number;
    product_name: string;
    variation_name: string;
    quantity: number;
    unit_price: number;
    discount_amount: number;
    total_price: number;
  }[];
  payments: {
    id: number;
    amount: number;
    method: PosPaymentMethod | string;
    status: string;
    reference_id: string | null;
  }[];
  total_items_amount: number;
  total_discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  final_amount: number;
  paid_amount: number;
  due_amount: number;
  sold_to: PosOrder["sold_to"];
  invoice: {
    invoice_number: string;
    total_amount: number;
    discount_amount: number;
    tax_rate: number;
    tax_amount: number;
    final_amount: number;
    buyer_full_name: string;
    buyer_national_code: string;
    buyer_phone: string;
  } | null;
}

export interface PosOrderRevision {
  id: number;
  reason: string;
  old_values: PosOrderRevisionSnapshot;
  new_values: PosOrderRevisionSnapshot;
  created_at: string;
  creator: { id: number; name: string } | null;
  journal_entries: {
    id: number;
    entry_number: string;
    entry_date: string;
    description: string;
    status: string;
    lines: {
      id: number;
      debit: number;
      credit: number;
      account: { id: number; code: string; name: string };
    }[];
  }[];
}

export interface PosCreateSalePayload {
  /** شناسه کاربر انتخاب‌شده/تازه‌ساخته — برای چسباندن کد ملی به پروفایل */
  customer_id?: number;
  /** پیش‌فاکتور مبدأ — بعد از ثبت سفارش، وضعیت آن «تبدیل‌شده» می‌شود */
  source_proforma_id?: number;
  customer?: {
    name?: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
    national_code?: string;
  };
  items: {
    variation_id: number;
    quantity: number;
    unit_price?: number | null;
    discount?: number;
    discount_type?: "amount" | "percent";
  }[];
  payments?: PosPaymentInput[];
  sale_type?: "cash" | "credit";
  discount_amount?: number;
  tax_rate?: number;
  issue_invoice?: boolean;
  note?: string;
}
