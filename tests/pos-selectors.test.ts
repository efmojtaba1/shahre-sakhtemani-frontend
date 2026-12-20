import { describe, expect, it } from "vitest";

import {
  appendPaymentRow,
  applyPaymentRowUpdate,
  applyTargetDelta,
  computePosCartTotals,
  filterPosCustomerResults,
  filterPosSearchResults,
  filterTodayInvoices,
  removePaymentRowAt,
} from "@/components/organisms/admin/admin-pos/pos-selectors";
import type { PaymentRow, TodayInvoiceRow } from "@/components/organisms/admin/admin-pos/pos-types";
import type { PosCartItem, PosSearchProduct } from "@/types/pos";
import type { PosCustomerSearchResult } from "@/hooks/queries/use-pos";

const cartItem = (over: Partial<PosCartItem> = {}): PosCartItem => ({
  variationId: 1,
  productId: 1,
  name: "سیمان",
  variationName: "",
  unitLabel: null,
  price: 100_000,
  creditPrice: null,
  maxQty: 10,
  isCreditSale: false,
  qty: 2,
  discount: 0,
  discountType: "amount",
  unitPrice: 100_000,
  ...over,
});

describe("computePosCartTotals", () => {
  it("sums rows and keeps an empty cart at zero", () => {
    const totals = computePosCartTotals([cartItem(), cartItem({ qty: 1, unitPrice: 50_000 })], [], null);
    expect(totals.subtotal).toBe(250_000);
    expect(totals.final).toBe(250_000);
    expect(totals.payable).toBe(250_000);
    expect(totals.taxRate).toBe(0);

    const empty = computePosCartTotals([], [], 10);
    expect(empty.final).toBe(0);
    expect(empty.due).toBe(0);
  });

  it("applies percent discounts capped at 100%", () => {
    const totals = computePosCartTotals(
      [cartItem({ qty: 1, discount: 10, discountType: "percent" })],
      [],
      0
    );
    expect(totals.discount).toBe(10_000);
    expect(totals.final).toBe(90_000);

    const over = computePosCartTotals(
      [cartItem({ qty: 1, discount: 150, discountType: "percent" })],
      [],
      0
    );
    expect(over.discount).toBe(100_000);
    expect(over.final).toBe(0);
  });

  it("caps amount discounts at the row gross", () => {
    const totals = computePosCartTotals([cartItem({ qty: 1, discount: 500_000 })], [], 0);
    expect(totals.discount).toBe(100_000);
    expect(totals.final).toBe(0);
  });

  it("rounds tax and payable the same way as the backend", () => {
    const totals = computePosCartTotals([cartItem({ qty: 1 })], [], 10);
    expect(totals.tax).toBe(10_000);
    expect(totals.final).toBe(110_000);
    expect(totals.payable).toBe(110_000);

    const odd = computePosCartTotals([cartItem({ qty: 1, unitPrice: 143_500 })], [], 10);
    expect(odd.tax).toBe(14_350);
    expect(odd.final).toBe(157_850);
    expect(odd.payable).toBe(158_000); // رند به هزارگان
  });

  it("computes paid and due from the payment rows", () => {
    const totals = computePosCartTotals(
      [cartItem({ qty: 1 })],
      [{ method: "cash", amount: 60_000, reference: "" }, { method: "pos", amount: 0, reference: "" }],
      0
    );
    expect(totals.paid).toBe(60_000);
    expect(totals.due).toBe(40_000);
  });
});

const product = (over: Partial<PosSearchProduct> = {}): PosSearchProduct => ({
  id: 1,
  name: "سیمان تیپ ۲",
  slug: "cement-2",
  barcode: "6260001",
  main_image: null,
  unit_label: "پاکت",
  is_credit_sale: false,
  category_name: null,
  supplier_name: null,
  variations: [
    { id: 1, sku: "CEM-50", name: "", price: 100, final_price: 100, credit_price: null, quantity: 5, is_active: true, has_discount: false },
  ],
  ...over,
});

describe("filterPosSearchResults", () => {
  const results = [product(), product({ id: 2, name: "آجر", barcode: "111", variations: [] })];

  it("returns nothing for an empty query", () => {
    expect(filterPosSearchResults("  ", results, { searching: false, debouncing: false })).toEqual([]);
  });

  it("passes fresh server results through", () => {
    expect(filterPosSearchResults("سیمان", results, { searching: false, debouncing: false })).toBe(results);
  });

  it("filters locally by name, barcode or sku while a request is pending", () => {
    expect(filterPosSearchResults("سیمان", results, { searching: true, debouncing: false })).toHaveLength(1);
    expect(filterPosSearchResults("6260001", results, { searching: true, debouncing: false })).toHaveLength(1);
    expect(filterPosSearchResults("cem-50", results, { searching: true, debouncing: false })).toHaveLength(1);
    expect(filterPosSearchResults("xyz", results, { searching: true, debouncing: false })).toHaveLength(0);
    // debounce در جریان هم مثل درخواست در جریان است
    expect(filterPosSearchResults("آجر", results, { searching: false, debouncing: true })).toHaveLength(1);
  });
});

const customer = (over: Partial<PosCustomerSearchResult> = {}): PosCustomerSearchResult =>
  ({ id: 1, name: "علی رضایی", mobile: "09121234567", email: null, ...over }) as PosCustomerSearchResult;

describe("filterPosCustomerResults", () => {
  const base = { walkInCustomer: false, selectedCustomerId: null, selectedCustomer: null };

  it("returns nothing for a walk-in customer", () => {
    expect(
      filterPosCustomerResults({ ...base, walkInCustomer: true, query: "علی", results: [customer()] })
    ).toEqual([]);
  });

  it("matches name and mobile with Arabic yeh/kaf normalization", () => {
    const results = [customer(), customer({ id: 2, name: "مریم", mobile: "09351112233" })];
    expect(filterPosCustomerResults({ ...base, query: "علي", results })).toHaveLength(1);
    expect(filterPosCustomerResults({ ...base, query: "0935", results })).toHaveLength(1);
    expect(filterPosCustomerResults({ ...base, query: "کسی", results })).toHaveLength(0);
  });

  it("keeps the selected customer visible even when missing from fresh results", () => {
    const selected = customer({ id: 9, name: "سارا" });
    const out = filterPosCustomerResults({
      ...base,
      query: "سارا",
      results: [],
      selectedCustomerId: 9,
      selectedCustomer: selected,
    });
    expect(out.map((c) => c.id)).toEqual([9]);
  });

  it("does not duplicate the selected customer when already in results", () => {
    const selected = customer({ id: 9, name: "سارا" });
    const out = filterPosCustomerResults({
      ...base,
      query: "سارا",
      results: [selected],
      selectedCustomerId: 9,
      selectedCustomer: selected,
    });
    expect(out).toHaveLength(1);
  });
});

describe("filterTodayInvoices", () => {
  const order = { id: 1, order_number: "POS-1001", sold_to: { name: "حسن", phone: "0912 345 6789" }, created_at: "2026-12-12" } as TodayInvoiceRow;
  const proforma = { id: 2, kind: "proforma", order_number: "PF-2002", buyer_name: "زهرا", created_at: "2026-12-12" } as TodayInvoiceRow;

  it("returns everything for an empty search", () => {
    expect(filterTodayInvoices([order, proforma], " ")).toHaveLength(2);
  });

  it("matches order number and buyer name", () => {
    expect(filterTodayInvoices([order, proforma], "pos-1001")).toEqual([order]);
    expect(filterTodayInvoices([order, proforma], "زهرا")).toEqual([proforma]);
  });

  it("matches phone digits with Persian/Arabic digits normalized", () => {
    expect(filterTodayInvoices([order, proforma], "۰۹۱۲۳۴۵۶۷۸۹")).toEqual([order]);
    expect(filterTodayInvoices([order, proforma], "345")).toEqual([order]);
  });

  it("never matches a proforma by phone", () => {
    expect(filterTodayInvoices([proforma], "0912")).toEqual([]);
  });
});

const row = (method: PaymentRow["method"], amount: number): PaymentRow => ({ method, amount, reference: "" });
const ctx = (over: Partial<Parameters<typeof applyPaymentRowUpdate>[3]> = {}) => ({
  isPayoutMode: false,
  overpayAmount: 0,
  paymentTarget: 1000,
  autoRemainderPaymentIndex: null,
  showMobileSubmitModal: false,
  ...over,
});

describe("applyPaymentRowUpdate", () => {
  it("rebalances the first row when a later row's amount changes", () => {
    const { rows } = applyPaymentRowUpdate(
      [row("pos", 1000), row("cash", 0)],
      1,
      { amount: 300 },
      ctx()
    );
    expect(rows[1].amount).toBe(300);
    expect(rows[0].amount).toBe(700);
  });

  it("clamps the edited amount to what is still due", () => {
    const { rows } = applyPaymentRowUpdate(
      [row("pos", 500), row("cash", 0), row("card_to_card", 400)],
      1,
      { amount: 5000 },
      ctx()
    );
    // due = 1000 - 400 = 600
    expect(rows[1].amount).toBe(600);
    expect(rows[0].amount).toBe(0);
  });

  it("keeps the total unchanged for a non-amount patch", () => {
    const { rows } = applyPaymentRowUpdate(
      [row("pos", 250), row("cash", 750)],
      0,
      { method: "card_to_card" },
      ctx()
    );
    expect(rows[0]).toEqual({ method: "card_to_card", amount: 250, reference: "" });
    expect(rows[1].amount).toBe(750);
  });

  it("balances the last row in payout mode", () => {
    const { rows } = applyPaymentRowUpdate(
      [row("pos", 0), row("cash", 0), row("cash", 0)],
      0,
      { amount: 400 },
      ctx({ isPayoutMode: true, overpayAmount: 1000 })
    );
    expect(rows[0].amount).toBe(400);
    expect(rows[2].amount).toBe(600);
  });

  it("balances the auto remainder row in payout mode when present", () => {
    const { rows } = applyPaymentRowUpdate(
      [row("pos", 0), row("cash", 0), row("cash", 0)],
      0,
      { amount: 400 },
      ctx({ isPayoutMode: true, overpayAmount: 1000, autoRemainderPaymentIndex: 1 })
    );
    expect(rows[1].amount).toBe(600);
    expect(rows[2].amount).toBe(0);
  });

  it("creates a cash row in the mobile modal and reports it", () => {
    const result = applyPaymentRowUpdate(
      [row("pos", 0)],
      0,
      { amount: 400 },
      ctx({ showMobileSubmitModal: true })
    );
    expect(result.pushedCashRow).toBe(true);
    expect(result.rows[1]).toEqual(row("cash", 600));
  });

  it("updates an existing cash row without reporting a push", () => {
    const result = applyPaymentRowUpdate(
      [row("pos", 0), row("cash", 100)],
      0,
      { amount: 400 },
      ctx({ showMobileSubmitModal: true })
    );
    expect(result.pushedCashRow).toBe(false);
    expect(result.rows[1].amount).toBe(600);
  });

  it("zeroes the cash row when the edited amount reaches the target", () => {
    const result = applyPaymentRowUpdate(
      [row("pos", 0), row("cash", 600)],
      0,
      { amount: 1000 },
      ctx({ showMobileSubmitModal: true })
    );
    expect(result.rows[1].amount).toBe(0);
  });
});

describe("appendPaymentRow", () => {
  it("adds the remainder as a new cash row", () => {
    expect(appendPaymentRow([row("pos", 400)], 1000)).toEqual([
      row("pos", 400),
      row("cash", 600),
    ]);
  });

  it("never adds a negative remainder", () => {
    expect(appendPaymentRow([row("pos", 1500)], 1000)[1].amount).toBe(0);
  });
});

describe("removePaymentRowAt", () => {
  it("returns the removed amount to the previous row", () => {
    expect(removePaymentRowAt([row("pos", 400), row("cash", 600)], 1)).toEqual([
      row("pos", 1000),
    ]);
  });

  it("merges into the new first row when removing row zero", () => {
    expect(removePaymentRowAt([row("pos", 400), row("cash", 600)], 0)).toEqual([
      row("cash", 1000),
    ]);
  });

  it("does not merge a zero amount", () => {
    expect(removePaymentRowAt([row("pos", 400), row("cash", 0)], 1)).toEqual([
      row("pos", 400),
    ]);
  });

  it("keeps the only row", () => {
    const rows = [row("pos", 400)];
    expect(removePaymentRowAt(rows, 0)).toBe(rows);
  });
});

describe("applyTargetDelta", () => {
  const rows = (): PaymentRow[] => [
    { method: "pos", amount: 100_000, reference: "" },
    { method: "cash", amount: 50_000, reference: "" },
  ];

  it("افزایش مبلغ هدف به ردیف اول می‌نشیند و مبلغ دستی بقیه دست نمی‌خورد", () => {
    const next = applyTargetDelta(rows(), 30_000);
    expect(next.map((r) => r.amount)).toEqual([130_000, 50_000]);
  });

  it("کاهش مبلغ هدف وقتی ردیف اول صفر شد به ردیف بعدی سرریز می‌شود", () => {
    const next = applyTargetDelta(rows(), -130_000);
    expect(next.map((r) => r.amount)).toEqual([0, 20_000]);
  });

  it("بدون تغییر، همان آرایه برمی‌گردد", () => {
    const input = rows();
    expect(applyTargetDelta(input, 0)).toBe(input);
  });

  it("کاهش بیشتر از جمع ردیف‌ها مبلغ منفی نمی‌سازد", () => {
    const next = applyTargetDelta(rows(), -500_000);
    expect(next.map((r) => r.amount)).toEqual([0, 0]);
  });
});
