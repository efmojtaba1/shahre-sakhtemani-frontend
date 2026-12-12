import { describe, expect, it } from "vitest";

import {
  computePosCartTotals,
  filterPosCustomerResults,
  filterPosSearchResults,
  filterTodayInvoices,
} from "@/components/organisms/admin/admin-pos/pos-selectors";
import type { TodayInvoiceRow } from "@/components/organisms/admin/admin-pos/pos-types";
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
