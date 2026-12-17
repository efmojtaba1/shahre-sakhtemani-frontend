"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { fetchPosProduct, usePosProductSearch } from "@/hooks/queries/use-pos";
import { useAdminSuppliers, useQuickCreateSupplier } from "@/hooks/queries/use-admin-suppliers";
import { useCreatePurchaseOrder, useWarehouses } from "@/hooks/queries/use-admin-finance";
import { PosCartTable } from "./admin-pos/PosCartTable";
import { PosSearchResults } from "./admin-pos/PosSearchResults";
import { PosNationalCodeInput, PosSaleTypeInner, PosSummaryInner } from "./admin-pos/PosFormSections";
import { computePosCartTotals } from "./admin-pos/pos-selectors";
import { applyNumericDigitDisplay, parseUnitPrice } from "./admin-pos/pos-format";
import type { PosCartItem, PosProductVariation, PosSearchProduct } from "@/types/pos";

type Party = { name: string; phone: string; nationalCode: string };
type SupplierOption = {
  id: number;
  shop_name?: string;
  full_name?: string;
  mobile?: string;
  business_phone?: string;
  national_id?: string;
  economic_code?: string;
};

/**
 * فرم فاکتور خرید بر مبنای همان اجزای فرم فروش حضوری (POS):
 * جستجوی محصول، جدول سبد، دکمه‌های نقدی/اعتباری، فیلد کد ملی و کارت جمع
 * از کامپوننت‌های POS استفاده شده‌اند؛ فقط منبع طرف حساب تامین‌کننده‌ها
 * و مقصد ثبت، فاکتور خرید است.
 */
export function AdminPurchaseInvoicePanel({
  initialProductId,
}: {
  /** ورود از پنل محصولات با ?product=ID */
  initialProductId?: number;
}) {
  const { t, locale } = useLocale();
  const { formatMoney, formatMoneyNoUnit, unitLabel } = useCurrency();

  // ── جستجوی محصول (همان هوک POS) ──
  const [search, setSearch] = useState("");
  const [activeProductIndex, setActiveProductIndex] = useState(-1);
  const productSearch = usePosProductSearch(search);
  const searchResults = (productSearch.data ?? []) as PosSearchProduct[];
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // ── سبد اقلام ──
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});

  // ── طرف حساب ──
  const { data: suppliers = [] } = useAdminSuppliers();
  const quickCreate = useQuickCreateSupplier();
  const [party, setParty] = useState<Party>({ name: "", phone: "", nationalCode: "" });
  const [partyId, setPartyId] = useState<number | null>(null);
  const [economicCode, setEconomicCode] = useState("");
  const [partyOpen, setPartyOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [error, setError] = useState("");

  // ── سربرگ فاکتور ──
  const [saleType, setSaleType] = useState<"cash" | "credit">("cash");
  const [dueAt, setDueAt] = useState("");
  const [paid, setPaid] = useState(0);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [waybillNumber, setWaybillNumber] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const { data: warehouses = [] } = useWarehouses(partyId ? String(partyId) : undefined);

  const create = useCreatePurchaseOrder();

  // ── جمع‌ها (همان تابع POS) ──
  const cartTotals = useMemo(() => computePosCartTotals(cart, [], 0), [cart]);
  const isMobileViewport = false;

  // ── جستجوی طرف حساب ──
  const partyQuery = party.name.trim();
  const filteredSuppliers = useMemo(() => {
    const list = suppliers as SupplierOption[];
    if (!partyQuery) return list.slice(0, 8);
    return list
      .filter((sup) => {
        const label = `${sup.shop_name ?? ""} ${sup.full_name ?? ""}`;
        return label.includes(partyQuery) || (sup.mobile ?? "").includes(partyQuery);
      })
      .slice(0, 8);
  }, [suppliers, partyQuery]);

  const pickSupplier = (sup: SupplierOption) => {
    setPartyId(sup.id);
    setParty({
      name: sup.shop_name ?? sup.full_name ?? `#${sup.id}`,
      phone: sup.mobile ?? sup.business_phone ?? "",
      nationalCode: sup.national_id ?? "",
    });
    setEconomicCode(sup.economic_code ?? "");
    setPartyOpen(false);
    setQuickOpen(false);
  };

  const submitQuickCreate = () => {
    setError("");
    if (!partyQuery) {
      setError("نام طرف حساب را وارد کنید.");
      return;
    }
    if (!/^09\d{9}$/.test(party.phone.trim())) {
      setError("شماره تماس باید با ۰۹ شروع شود و ۱۱ رقم باشد.");
      return;
    }
    quickCreate.mutate(
      {
        full_name: partyQuery,
        mobile: party.phone.trim(),
        national_id: party.nationalCode.trim() || undefined,
        economic_code: economicCode.trim() || undefined,
      },
      {
        onSuccess: (sup) => pickSupplier(sup as SupplierOption),
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  // ── عملیات سبد ──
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

  // ورود از پنل محصولات: محصول انتخاب‌شده مستقیم به سبد اضافه شود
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
    setPartyId(null);
    setEconomicCode("");
    setSaleType("cash");
    setDueAt("");
    setPaid(0);
    setInvoiceNumber("");
    setWarehouseId("");
    setWaybillNumber("");
    setVehiclePlate("");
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
    const gross = cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const discount = cart.reduce((sum, i) => sum + rowDiscount(i), 0);
    const total = gross - discount;
    create.mutate(
      {
        supplier_id: partyId,
        receive_now: true,
        payment_type: saleType,
        payment_method: paid > 0 ? "cash" : undefined,
        paid_amount: Math.min(paid, total),
        discount_amount: discount,
        invoice_number: invoiceNumber.trim() || undefined,
        due_at: saleType === "credit" ? dueAt || undefined : undefined,
        warehouse_id: warehouseId ? Number(warehouseId) : undefined,
        waybill_number: waybillNumber.trim() || undefined,
        vehicle_plate: vehiclePlate.trim() || undefined,
        items: cart.map((i) => ({
          product_variation_id: i.variationId,
          quantity: i.qty,
          unit_cost: i.unitPrice,
          discount_amount: rowDiscount(i),
        })),
      },
      {
        onSuccess: () => resetForm(),
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const fieldClass =
    "h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white";

  return (
    <div className="flex flex-col gap-3">
      {/* جستجوی محصول */}
      <div className="relative">
        <Input
          id="purchase-product-search"
          label={t("admin.posProductSearch")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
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
        />
        <PosSearchResults
          search={search}
          searching={productSearch.isFetching}
          results={searchResults}
          displayedResults={searchResults}
          resultsRef={resultsRef}
          viewportRef={resultsRef}
          height={null}
          activeIndex={activeProductIndex}
          onActiveIndexChange={setActiveProductIndex}
          onAddToCart={addToCart}
          t={t}
          formatMoney={formatMoney}
        />
      </div>

      {/* طرف حساب + نوع فاکتور */}
      <div className="grid gap-2 lg:grid-cols-2">
        <div className="relative flex flex-col gap-1">
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <Input
                id="purchase-party"
                label="طرف حساب"
                value={party.name}
                onChange={(e) => {
                  setParty((pr) => ({ ...pr, name: e.target.value }));
                  setPartyOpen(true);
                  if (partyId) setPartyId(null);
                }}
                onFocus={() => setPartyOpen(true)}
                onBlur={() => setTimeout(() => setPartyOpen(false), 150)}
              />
            </div>
            {partyId && (
              <Link
                href={`/admin/suppliers/${partyId}`}
                title="ویرایش اطلاعات طرف حساب"
                className="mt-6 inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 text-zinc-500 transition hover:border-orange-300 hover:text-orange-400 dark:border-white/10 dark:text-gray-300"
              >
                <Icon name="pencil-square" className="h-4 w-4" />
              </Link>
            )}
          </div>
          {partyOpen && (
            <div className="absolute top-full z-40 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-zinc-800">
              {filteredSuppliers.map((sup) => (
                <button
                  key={sup.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickSupplier(sup)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-right text-xs text-zinc-700 transition hover:bg-orange-50 dark:text-gray-200 dark:hover:bg-white/5"
                >
                  <span className="truncate">{sup.shop_name ?? sup.full_name ?? `#${sup.id}`}</span>
                  <span dir="ltr" className="shrink-0 text-[11px] text-gray-400">
                    {sup.mobile ?? sup.business_phone ?? ""}
                  </span>
                </button>
              ))}
              {filteredSuppliers.length === 0 && (
                <p className="px-3 py-1.5 text-[11px] text-gray-400">طرف حسابی با این نام پیدا نشد.</p>
              )}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuickOpen(true);
                  setPartyOpen(false);
                }}
                className="mt-1 w-full border-t border-gray-100 px-3 py-1.5 text-right text-xs font-dana-medium text-orange-500 transition hover:bg-orange-50 dark:border-white/10 dark:hover:bg-white/5"
              >
                + ثبت طرف حساب جدید{partyQuery ? `: ${partyQuery}` : ""}
              </button>
            </div>
          )}
          {quickOpen && (
            <div className="grid gap-2 rounded-xl border border-dashed border-orange-300/60 p-2 sm:grid-cols-3">
              <Input
                id="purchase-party-phone"
                label="شماره تماس"
                dir="ltr"
                inputMode="numeric"
                value={party.phone}
                onChange={(e) => setParty((pr) => ({ ...pr, phone: e.target.value }))}
              />
              <PosNationalCodeInput
                id="purchase-party-national"
                customer={party}
                isMobileViewport={isMobileViewport}
                locale={locale}
                searchInputRef={searchInputRef}
                setCustomer={(updater) =>
                  setParty((pr) => {
                    const next = typeof updater === "function" ? updater(pr) : updater;
                    return { ...pr, nationalCode: next.nationalCode };
                  })
                }
                t={t}
              />
              <Input
                id="purchase-party-economic"
                label="کد اقتصادی"
                dir="ltr"
                inputMode="numeric"
                value={economicCode}
                onChange={(e) => setEconomicCode(e.target.value)}
              />
              <div className="flex gap-2 sm:col-span-3">
                <Button className="!py-1.5 !px-3 !text-xs" disabled={quickCreate.isPending} onClick={submitQuickCreate}>
                  ثبت طرف حساب
                </Button>
                <Button variant="ghost" className="!py-1.5 !px-3 !text-xs" onClick={() => setQuickOpen(false)}>
                  انصراف
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex min-h-0 items-center gap-2">
            <PosSaleTypeInner
              cart={cart}
              handleSaleTypeChange={(type) => {
                setSaleType(type);
                if (type === "cash") setDueAt("");
              }}
              issueInvoice={false}
              saleType={saleType}
              t={t}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {saleType === "credit" && (
              <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
                سررسید
                <input type="date" dir="ltr" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className={fieldClass} />
              </label>
            )}
            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              انبار مقصد
              <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className={fieldClass}>
                <option value="">انتخاب انبار…</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.is_default ? `${w.name} (پیش‌فرض)` : w.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              شماره بارنامه
              <input type="text" dir="ltr" value={waybillNumber} onChange={(e) => setWaybillNumber(e.target.value)} className={fieldClass} />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              پلاک خودرو
              <input type="text" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} className={fieldClass} />
            </label>
          </div>
        </div>
      </div>

      {/* سبد اقلام (جدول POS) */}
      <div className="min-h-[220px] overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10">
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
          onAmountDraft={(key, value) =>
            setAmountDrafts((d) => {
              const next = { ...d };
              if (value === undefined) delete next[key];
              else next[key] = value;
              return next;
            })
          }
        />
      </div>

      {/* جمع و ثبت */}
      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
            شماره فاکتور
            <input type="text" dir="ltr" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className={fieldClass} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
            مبلغ پرداختی
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={paid === 0 ? "" : paid}
              onChange={(e) => setPaid(parseUnitPrice(e.target.value))}
              className={fieldClass}
            />
          </label>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border border-gray-200 p-3 dark:border-white/10">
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
            paymentTarget={0}
            t={t}
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-2">
            <Button className="flex-1 !py-2 !text-sm" disabled={create.isPending} onClick={submit}>
              {create.isPending ? "در حال ثبت…" : "ثبت فاکتور و رسید انبار"}
            </Button>
            <Button variant="ghost" className="!py-2 !text-sm" onClick={resetForm}>
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
