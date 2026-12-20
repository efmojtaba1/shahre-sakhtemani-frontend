/**
 * تایپ‌های مشترک پنل حسابداری و مالی ادمین (فازهای ۲-۷ نقشه راه)
 * مطابق شکل پاسخ کنترلرهای بک‌اند
 */

// ─── گزارش‌های حسابداری (فاز ۷) ───

export interface TrialBalanceRow {
  id: number;
  code: string;
  name: string;
  type: "asset" | "liability" | "equity" | "revenue" | "expense";
  debit: number;
  credit: number;
}

export interface ProfitLossData {
  from: string;
  to: string;
  revenues: { code: string; name: string; amount: number }[];
  expenses: { code: string; name: string; amount: number }[];
  total_revenue: number;
  cogs: number;
  gross_profit: number;
  other_expenses: number;
  net_profit: number;
}

export interface BalanceSheetData {
  as_of: string;
  assets: { code: string; name: string; amount: number }[];
  liabilities: { code: string; name: string; amount: number }[];
  equity: { code: string; name: string; amount: number }[];
  retained_earnings: number;
  total_assets: number;
  total_liabilities: number;
  total_equity: number;
  balanced: boolean;
}

export interface GeneralLedgerRow {
  id: number;
  entry_date: string;
  entry_number: string;
  entry_description: string;
  account_id: number;
  description: string | null;
  debit: number;
  credit: number;
  running_balance: number;
  account?: { id: number; code: string; name: string; type: string } | null;
}

export interface CashFlowData {
  from: string;
  to: string;
  opening_balance: number;
  inflow: number;
  outflow: number;
  net_change: number;
  closing_balance: number;
  transactions: {
    id: number;
    entry_date: string;
    entry_number: string;
    entry_description: string;
    debit: number;
    credit: number;
    account?: { id: number; code: string; name: string } | null;
  }[];
}

// ─── انبار (فاز ۳) ───

export interface InventoryValuationRow {
  id: number;
  variation_id: number;
  product_name: string;
  variation_name: string;
  sku: string;
  quantity: number;
  unit_cost: number;
  total_value: number;
  cost_source: "weighted_average" | "cost_price";
}

export interface StockMovementRow {
  id: number;
  variation_id: number | null;
  change_amount: number;
  new_stock: number;
  reason: string;
  user: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface StockCountItemRow {
  id: number;
  product_variation_id: number;
  system_quantity: number;
  counted_quantity: number;
  variance: number;
  variation?: { id: number; name: string; sku: string } | null;
}

export interface StockCountRow {
  id: number;
  status: "draft" | "adjusted";
  note: string | null;
  adjusted_at: string | null;
  items_count?: number;
  items?: StockCountItemRow[];
}

// ─── مالیات (فاز ۵) ───

export interface TaxReportData {
  from: string;
  to: string;
  sales: { count: number; base: number; tax: number; discount: number };
  cancelled: { count: number; tax: number };
  refunds: { count: number; tax: number };
  tax_payable: number;
}

// ─── پیش‌فاکتور (فاز ۲) ───

export interface ProformaRow {
  id: number;
  proforma_number: string;
  status: "draft" | "sent" | "approved" | "converted" | "cancelled" | string;
  buyer_name: string | null;
  buyer_phone: string | null;
  buyer_national_code?: string | null;
  valid_until: string | null;
  subtotal_amount: number;
  discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  final_amount: number;
  created_at: string;
  user?: { id: number; first_name: string; last_name: string } | null;
  converted_order_id?: number | null;
}

// ─── سفارش خرید (فاز ۳) ───

export interface PurchaseOrderRow {
  id: number;
  purchase_number: string;
  status: "draft" | "approved" | "received" | "partial" | "cancelled" | string;
  subtotal_amount: number;
  discount_amount?: number;
  shipping_amount?: number;
  tax_amount?: number;
  paid_amount?: number;
  total_amount: number;
  /** شماره فاکتور تأمین‌کننده */
  invoice_number?: string | null;
  invoice_date?: string | null;
  due_at?: string | null;
  payment_type?: "cash" | "credit" | string;
  payment_method?: string | null;
  ordered_at: string | null;
  expected_at: string | null;
  created_at: string;
  supplier?: { id: number; name?: string } | null;
  /** طرف حساب فاکتور (جدید) */
  party?: {
    id: number;
    name?: string;
    mobile?: string | null;
    national_id?: string | null;
    economic_code?: string | null;
  } | null;
  party_id?: number | null;
  supplier_id?: number | null;
  /** انبار مقصد فاکتور — همکار می‌تواند چند انبار داشته باشد */
  warehouse_id?: number | null;
  warehouse?: { id: number; name: string } | null;
  waybill_number?: string | null;
  vehicle_plate?: string | null;
  /** پرداخت‌های بعدی فاکتور (چک/حواله/نقدی) */
  payments?: PurchasePaymentRow[];
}

export interface PurchasePaymentRow {
  id: number;
  amount: number;
  method: string;
  reference: string | null;
  paid_at: string | null;
  note?: string | null;
  /** نوع ردیف: نقدی (تسویه‌شده) یا اعتباری (چک/امانی) */
  payment_type?: "cash" | "credit" | string | null;
  due_at?: string | null;
  bank_name?: string | null;
  sayad_id?: string | null;
  serial_number?: string | null;
  card_last4?: string | null;
}

/** ردیف کالای فاکتور خرید (در جزئیات فاکتور از show برمی‌گردد) */
export interface PurchaseOrderItemRow {
  id: number;
  product_id: number;
  product_variation_id: number;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost: number;
  discount_amount: number;
  total_cost: number;
  product_name: string | null;
  variation_name: string | null;
}

/** جزئیات کامل فاکتور خرید: GET purchase-orders/{id} */
export interface PurchaseOrderDetail extends PurchaseOrderRow {
  items: PurchaseOrderItemRow[];
  notes?: string | null;
  updated_at?: string | null;
}

// ─── بانک و تطبیق (فاز ۶) ───

export interface BankAccountRow {
  id: number;
  name: string;
  bank_name: string;
  account_number: string | null;
  iban: string | null;
  card_number: string | null;
  type: "bank" | "pos" | "card_to_card" | "cash" | string;
  is_active: boolean;
  unmatched_count?: number;
}

export interface BankTransactionRow {
  id: number;
  direction: "in" | "out";
  amount: number;
  transaction_date: string;
  reference_number: string | null;
  description: string | null;
  status: "unmatched" | "matched" | string;
  matched_payment?: { id: number; reference_id: string | null } | null;
}

// ─── شیفت POS (فاز ۶) ───

export interface PosShiftRow {
  id: number;
  operator_id: number;
  status: "open" | "closed" | string;
  opened_at: string;
  closed_at: string | null;
  opening_cash: number;
  expected_cash: number | null;
  actual_cash: number | null;
  difference: number | null;
  note: string | null;
  operator?: { id: number; name?: string } | null;
}

// ─── اقساط و چک (فاز ۶) ───

export interface ChequeRow {
  id: number;
  amount: number;
  due_date: string;
  status: "in_circulation" | "deposited" | "cleared" | "bounced" | "cancelled" | string;
  cheque_number: string | null;
}

export interface InstallmentRow {
  id: number;
  order_id: number;
  installment_number: number;
  amount: number;
  paid_amount: number;
  due_at: string;
  status: "pending" | "partially_paid" | "paid" | "overdue" | string;
  note: string | null;
  order?: { id: number; order_number: string; final_amount: number } | null;
  cheques?: ChequeRow[];
}

// ─── اصلاحیه سفارش (فاز ۲) ───

export interface AdjustmentNoteRow {
  id: number;
  order_id: number;
  type: "credit" | "debit";
  amount: number;
  reason: string;
  created_by: number | null;
  created_at: string;
  creator?: { id: number; name: string } | null;
}

/** پاسخ صفحه‌بندی لاراول */
export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}
