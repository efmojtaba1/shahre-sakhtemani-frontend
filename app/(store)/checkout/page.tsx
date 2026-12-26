"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Field } from "@/components/auth/AuthKit";
import { lineKey, useCartStore } from "@/stores/cart";
import { num, productsApi } from "@/lib/api/products";
import { checkoutApi } from "@/lib/api/orders";
import { api, toApiError } from "@/lib/api/client";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { ProvinceCitySelect } from "@/components/ui/ProvinceCitySelect";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

/**
 * Checkout per Digikala-style flow adapted to the figma palette:
 * 1) آدرس و تحویل‌گیرنده  2) کد تخفیف  3) درگاه پرداخت (زرین‌پال/زیبال)
 * → POST /orders → redirect به درگاه یا صفحه موفقیت.
 */
type Step = "address" | "payment" | "done";

type ShippingMethodQuote = {
  id: number;
  code: string;
  name: string;
  estimated_days: number;
  total_cost: number;
};

/** یک گروه ارسال = تأمین‌کننده × کلاس ارسال؛ هر گروه روش/کرایهٔ خودش را دارد */
type ShippingGroupQuote = {
  key: string;
  supplier_id: number | null;
  supplier_name: string | null;
  shipping_class: string | null;
  shipping_class_label: string | null;
  weight_kg: number;
  subtotal: number;
  distance_km: number | null;
  quote_available: boolean;
  quote_required: boolean;
  methods: ShippingMethodQuote[];
};

type ShippingQuoteState = {
  key: string;
  groups: ShippingGroupQuote[];
  error: string | null;
};

type GroupSelection =
  | {
      kind: "method";
      method: ShippingMethodQuote;
      cost: number;
      /** روش انتخاب‌شدهٔ قبلی دیگر در فهرست این گروه نیست (تعرفه/مسیر عوض شده) */
      stale?: boolean;
    }
  | { kind: "quote"; cost: 0 }
  | { kind: "unavailable"; cost: 0 };

/** انتخاب فعلی هر گروه: روش انتخاب‌شده، استعلام کرایه، یا در دسترس نبودن */
function resolveGroupSelection(
  group: ShippingGroupQuote,
  chosen: Record<string, number>,
): GroupSelection {
  if (group.quote_required) return { kind: "quote", cost: 0 };
  if (group.methods.length === 0) return { kind: "unavailable", cost: 0 };

  const chosenId = chosen[group.key];
  const chosenMethod = chosenId ? group.methods.find((m) => m.id === chosenId) : undefined;
  const method =
    chosenMethod ??
    group.methods.reduce<ShippingMethodQuote>(
      (cheapest, m) => (m.total_cost < cheapest.total_cost ? m : cheapest),
      group.methods[0],
    );

  // انتخاب قبلی معتبر نبوده و ارزان‌ترین اعمال شده؛ به کاربر گفته می‌شود
  // تا فکر نکند همان روشی که کلیک کرده هنوز فعال است.
  return { kind: "method", method, cost: method.total_cost, stale: Boolean(chosenId && !chosenMethod) };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, total, clear, healVariation } = useCartStore();
  const [step, setStep] = useState<Step>("address");
  const [gateway, setGateway] = useState<"zarinpal" | "zibal">("zarinpal");
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  const [receiver, setReceiver] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [address, setAddress] = useState("");
  const [postal, setPostal] = useState("");
  const [slot, setSlot] = useState("");
  /** موقعیت دقیق مشتری (اختیاری) برای شعاع/کرایهٔ پیک موتوری */
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  /** طبقهٔ مقصد و آسانسور (اختیاری) — مبنای «هزینهٔ هر طبقه» حمل سنگین */
  const [floor, setFloor] = useState("");
  const [hasElevator, setHasElevator] = useState(false);
  /** نحوهٔ تحویل به پیک: درب منزل یا مشتری پایین می‌آید (جلوگیری از اختلاف) */
  const [handover, setHandover] = useState<"door" | "downstairs">("door");
  /** طبقاتِ بدون آسانسور — همین عدد مبنای کرایه و سفارش است */
  const floorCount = hasElevator ? "" : floor.trim();

  const [selectedMethods, setSelectedMethods] = useState<Record<string, number>>({});
  /** مقصدی که انتخاب روش‌های فعلی برایش انجام شده — با تغییر مقصد، انتخاب‌ها باطل می‌شوند */
  const [selectedFor, setSelectedFor] = useState<string>("");
  const [quote, setQuote] = useState<ShippingQuoteState | null>(null);

  /**
   * خطوطی که شناسهٔ تنوع ندارند از سبدِ نسخهٔ قبل آمده‌اند (کلید خرید آن‌ها
   * products.id بود). تا وقتی اصلاح نشوند قیمت ارسال سفارش داده نمی‌شود.
   */
  const legacyLines = lines.filter((l) => !(l.variationId > 0));

  const quoteKey =
    province && city && lines.length > 0 && legacyLines.length === 0
      ? JSON.stringify([
          province,
          city,
          coords?.lat ?? null,
          coords?.lng ?? null,
          floorCount.trim() || null,
          lines.map((l) => [l.variationId, l.qty]),
        ])
      : "";

  useEffect(() => {
    if (!quoteKey) return;
    let cancelled = false;
    // debounce کوتاه: تایپ تعداد طبقات یا تغییر سبد نباید برای هر کاراکتر یک
    // استعلام کامل (محاسبهٔ مسیر/تعرفه) به سرور بفرستد.
    const timer = setTimeout(() => {
      api
        .post<{ data: { groups?: ShippingGroupQuote[] } }>("/user/shipping/quote", {
          items: lines.map((l) => ({ product_variation_id: l.variationId, quantity: l.qty })),
          province,
          city,
          latitude: coords?.lat,
          longitude: coords?.lng,
          floor_count: floorCount.trim() ? Number(floorCount) : undefined,
        })
        .then((res) => {
          if (!cancelled) {
            setQuote({ key: quoteKey, groups: res.data.data.groups ?? [], error: null });
          }
        })
        .catch((e) => {
          if (!cancelled) setQuote({ key: quoteKey, groups: [], error: toApiError(e).message });
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [quoteKey, province, city, coords, floorCount, lines]);

  /**
   * سبدِ نسخهٔ قبل: شناسهٔ محصول را به‌عنوان کلید خرید ذخیره کرده است. یک‌بار
   * برای هر خط، محصول را می‌خوانیم و `default_variation_id` را جای variationId
   * می‌گذاریم تا چک‌اوت و قیمت ارسال درست کار کنند.
   */
  /** کلید پایدار برای dep افکت (آرایهٔ فیلترشده هر رندر شیء جدید است) */
  const legacyKey = legacyLines.map((l) => l.productId).join(",");

  useEffect(() => {
    if (legacyLines.length === 0) return;
    let cancelled = false;

    void Promise.all(
      legacyLines.map(async (line) => {
        try {
          const res = await productsApi.single(line.slug || line.productId);
          const raw = res && typeof res === "object" && "data" in res ? res.data : res;
          const product = raw as {
            default_variation_id?: number | null;
            variations?: { id: number; is_active?: boolean }[];
          } | null;
          const fromField = num(product?.default_variation_id);
          const fromList =
            product?.variations?.find((v) => v.is_active !== false)?.id ?? 0;
          const healed = fromField || fromList;
          if (!cancelled && healed > 0) healVariation(line.productId, healed);
        } catch {
          /* خطای شبکه — پیام legacy باقی می‌ماند و کاربر می‌تواند سبد را بازسازی کند */
        }
      }),
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- legacyKey نمایندهٔ legacyLines است
  }, [legacyKey, healVariation]);

  const currentQuote = quote?.key === quoteKey ? quote : null;
  const groups = currentQuote?.groups ?? [];

  // انتخاب‌های مقصد قبلی برای مقصد جدید معتبر نیستند؛ مقدارها به‌صورت مشتق
  // محاسبه می‌شوند (بدون setState در effect) تا انتخاب کهنه حتی یک رندر هم
  // معتبر دیده نشود.
  const activeSelections = selectedFor === quoteKey ? selectedMethods : {};
  const selections: Record<string, GroupSelection> = {};
  for (const group of groups) {
    selections[group.key] = resolveGroupSelection(group, activeSelections);
  }
  const selectionList = Object.values(selections);
  const shipping = selectionList.reduce((sum, s) => sum + s.cost, 0);
  const hasUnavailableGroup = selectionList.some((s) => s.kind === "unavailable");
  const hasQuoteGroup = selectionList.some((s) => s.kind === "quote");
  const payable = Math.max(0, total() - discount + shipping);

  /** موقعیت مکانی تقریبی مشتری برای محاسبهٔ کرایهٔ پیک بر اساس فاصلهٔ واقعی */
  const locateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("مرورگر شما از دریافت موقعیت مکانی پشتیبانی نمی‌کند.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError("دریافت موقعیت مکانی ممکن نشد؛ می‌توانید بدون آن ادامه دهید.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  /** نقشهٔ «کلید گروه → شناسهٔ روش» که به بک‌اند فرستاده می‌شود (گروه‌های استعلامی در آن نیستند) */
  const buildShippingMethodsPayload = () => {
    const payload: Record<string, number> = {};
    for (const [key, selection] of Object.entries(selections)) {
      if (selection.kind === "method") payload[key] = selection.method.id;
    }
    return payload;
  };

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    setError(null);
    try {
      const res = (await checkoutApi.checkCoupon(coupon, total())) as {
        discount?: number;
        amount?: number;
      };
      setDiscount(Number(res.discount ?? res.amount ?? 0));
    } catch {
      setError("کد تخفیف معتبر نیست یا قابل استفاده نیست");
    }
  };

  const submitOrder = async () => {
    if (legacyLines.length > 0) {
      setError("سبد شما از نسخهٔ قبلی سایت است؛ لطفاً صفحه را دوباره بارگذاری کنید");
      return;
    }
    if (!currentQuote || hasUnavailableGroup || groups.length === 0) {
      setError(
        !currentQuote
          ? "هزینه ارسال هنوز محاسبه نشده است؛ چند لحظه صبر کنید."
          : "برای یکی از مرسوله‌ها روش ارسال معتبری وجود ندارد.",
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = (await api.post("/user/checkout", {
        items: lines.map((l) => ({ product_variation_id: l.variationId, quantity: l.qty })),
        coupon_code: coupon || undefined,
        gateway,
        receiver_name: receiver,
        receiver_phone: normalizeIranMobile(phone),
        province,
        city,
        address,
        postal_code: postal || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
        floor_count: floorCount.trim() ? Number(floorCount) : undefined,
        floor: floor.trim() ? Number(floor) : undefined,
        has_elevator: floor.trim() ? hasElevator : undefined,
        handover,
        delivery_slot: slot || undefined,
        shipping_methods: buildShippingMethodsPayload(),
        save_address: true,
      })).data as { order_number?: string; redirect_url?: string };
      // typed via any-cast to match backend shape
      if (res.redirect_url) {
        window.location.assign(res.redirect_url);
        return;
      }
      setOrderNumber(res.order_number ?? null);
      setStep("done");
      clear();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  /* ── done ── */
  if (step === "done") {
    return (
      <div className="min-h-dvh bg-surface-muted">
        <SiteHeader />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <div className="rounded-3xl bg-white p-10 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            <span className="text-6xl">✅</span>
            <h1 className="mt-4 font-display text-2xl text-title-indigo">سفارش ثبت شد</h1>
            {orderNumber && (
              <p className="num mt-2 text-sm text-ink-secondary">
                شماره سفارش: {orderNumber}
              </p>
            )}
            <p className="mt-3 text-sm leading-6 text-ink-secondary">
              جهت تکمیل پرداخت به درگاه منتقل می‌شوید — در صورت عدم پرداخت، سفارش در
              بخش «سفارش‌های من» قابل پرداخت مجدد است.
            </p>
            {hasQuoteGroup && (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                کرایهٔ باربری مرسولهٔ استعلامی پس از اعلام فروشنده از طریق لینک پرداخت
                جداگانه در صفحهٔ سفارش قابل پرداخت است.
              </p>
            )}
            <button
              onClick={() => router.push("/account/orders")}
              className="mt-6 h-12 w-full rounded-2xl bg-brand font-bold text-white hover:bg-brand-dark"
            >
              مشاهده سفارش‌های من
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── empty cart ── */
  if (lines.length === 0) {
    return (
      <div className="min-h-dvh bg-surface-muted">
        <SiteHeader />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/empty-cart.webp" alt="" className="mx-auto w-52" />
          <p className="mt-4 font-bold text-ink">سبد خرید شما خالی است</p>
          <button
            onClick={() => router.push("/")}
            className="mt-5 rounded-xl bg-brand px-8 py-3 text-sm font-bold text-white"
          >
            بازگشت به فروشگاه
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />

      <div className="md:mx-auto md:max-w-[1100px] px-4 py-6">
        {/* steps indicator */}
        <div className="mb-6 flex items-center justify-center gap-3 text-xs font-bold md:text-sm">
          {(["address", "payment"] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full",
                  step === s || (step === "payment" && s === "address")
                    ? "bg-brand text-white"
                    : "bg-field text-ink-muted",
                )}
              >
                {i + 1}
              </span>
              <span className={step === s ? "text-brand" : "text-ink-muted"}>
                {s === "address" ? "اطلاعات ارسال" : "پرداخت"}
              </span>
              {i === 0 && <span className="mx-1 h-px w-8 bg-border-subtle" />}
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          {/* main column */}
          <div className="space-y-4">
            {/* ── STEP 1: address ── */}
            {step === "address" && (
              <div className="rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:p-6">
                <h2 className="mb-4 text-right text-base font-bold text-ink">
                  اطلاعات ارسال سفارش
                </h2>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="نام تحویل‌گیرنده" value={receiver} onChange={(e) => setReceiver(e.target.value)} />
                  <Field label="شماره همراه" dir="ltr" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  <div className="[&_label]:hidden">
                    <ProvinceCitySelect
                      province={province}
                      city={city}
                      onProvince={setProvince}
                      onCity={setCity}
                    />
                  </div>
                  <Field label="کد پستی (اختیاری)" dir="ltr" inputMode="numeric" value={postal} onChange={(e) => setPostal(e.target.value)} />
                  <div className="md:col-span-2">
                    <Field label="آدرس کامل" value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                  {/* طبقه و آسانسور: مبنای «هزینهٔ هر طبقه» و هماهنگی با پیک */}
                  <Field
                    label="طبقه (اختیاری)"
                    dir="ltr"
                    inputMode="numeric"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value.replace(/[^\d]/g, ""))}
                  />
                  <div>
                    <span className="mb-2 block text-right text-sm text-ink-secondary">آسانسور :</span>
                    <div className="grid grid-cols-2 gap-2">
                      <ChoiceButton active={hasElevator} onClick={() => setHasElevator(true)}>
                        دارد
                      </ChoiceButton>
                      <ChoiceButton active={!hasElevator} onClick={() => setHasElevator(false)}>
                        ندارد
                      </ChoiceButton>
                    </div>
                  </div>
                  {/* نحوهٔ تحویل: از قبل مشخص باشد پیک باید بالا بیاید یا مشتری پایین می‌آید */}
                  <div className="md:col-span-2">
                    <span className="mb-2 block text-right text-sm text-ink-secondary">تحویل سفارش :</span>
                    <div className="grid grid-cols-2 gap-2">
                      <ChoiceButton active={handover === "door"} onClick={() => setHandover("door")}>
                        درب منزل تحویل می‌گیرم
                      </ChoiceButton>
                      <ChoiceButton active={handover === "downstairs"} onClick={() => setHandover("downstairs")}>
                        خودم پایین می‌آیم
                      </ChoiceButton>
                    </div>
                  </div>
                  {/* موقعیت مکانی اختیاری: کرایهٔ پیک موتوری با فاصلهٔ واقعی و شعاع
                      مجاز تأمین‌کننده محاسبه می‌شود (فاز ۵). */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-field px-3 py-2 md:col-span-2">
                    <p className="text-xs leading-5 text-ink-secondary">
                      {coords
                        ? "موقعیت مکانی ثبت شد — کرایهٔ پیک بر اساس فاصلهٔ واقعی محاسبه می‌شود."
                        : "برای محاسبهٔ دقیق کرایهٔ پیک موتوری، موقعیت مکانی خود را ثبت کنید (اختیاری)."}
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      {coords && (
                        <button
                          type="button"
                          onClick={() => setCoords(null)}
                          className="h-9 rounded-xl border border-border-subtle px-3 text-xs font-bold text-ink-secondary"
                        >
                          حذف موقعیت
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={locateMe}
                        disabled={locating}
                        className="h-9 rounded-xl bg-white px-3 text-xs font-bold text-brand disabled:opacity-60"
                      >
                        {locating ? "در حال دریافت..." : coords ? "به‌روزرسانی موقعیت" : "دریافت موقعیت مکانی"}
                      </button>
                    </div>
                  </div>
                </div>
                {/* خطای مرحلهٔ آدرس باید همان‌جا دیده شود؛ قبلاً error فقط در
                    مرحلهٔ پرداخت رندر می‌شد و خطای کوپن/روش ارسال/دکمهٔ ادامه
                    بی‌صدا می‌ماند و کاربر فکر می‌کرد دکمه کار نمی‌کند. */}
                {error && (
                  <p className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm leading-6 text-danger">{error}</p>
                )}
                {legacyLines.length > 0 && (
                  <p className="mt-4 rounded-xl bg-field px-3 py-2 text-xs leading-5 text-ink-secondary">
                    سبد شما از نسخهٔ قبلی سایت است؛ در حال هم‌سان‌سازی اقلام برای محاسبهٔ
                    هزینهٔ ارسال. چند لحظه صبر کنید یا محصول را دوباره به سبد اضافه کنید.
                  </p>
                )}
                {quoteKey && (
                  <div className="mt-4 space-y-3">
                    <label className="block text-right text-sm text-ink-secondary">روش ارسال :</label>
                    {currentQuote === null ? (
                      <p className="text-xs text-ink-muted">در حال محاسبه هزینه ارسال...</p>
                    ) : currentQuote.error ? (
                      <p className="text-sm text-danger">{currentQuote.error}</p>
                    ) : groups.length === 0 ? (
                      <p className="text-sm text-danger">
                        برای این مقصد روش ارسالی در دسترس نیست. لطفاً شهر مقصد را بررسی کنید یا با پشتیبانی تماس بگیرید.
                      </p>
                    ) : (
                      groups.map((group) => {
                        const selection = selections[group.key];
                        return (
                          <div
                            key={group.key}
                            className="rounded-xl border border-border-subtle p-3"
                          >
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
                              <span className="font-bold text-ink">
                                {group.supplier_name ?? "فروشنده"}
                              </span>
                              <span className="text-ink-muted">
                                {group.shipping_class_label ?? "مرسوله"} ·{" "}
                                <span className="num">{group.weight_kg}</span> کیلوگرم
                              </span>
                            </div>

                            {selection.kind === "quote" ? (
                              <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                                این مرسوله نرخ ثابت ندارد؛ کرایهٔ آن پس از بررسی فروشنده اعلام
                                می‌شود و جداگانه از طریق لینک پرداخت تسویه می‌گردد. تا پرداخت
                                کرایه، مرسوله برای ارسال نگه داشته می‌شود.
                              </div>
                            ) : selection.kind === "unavailable" ? (
                              <p className="text-sm text-danger">
                                برای این مرسوله روش ارسالی در دسترس نیست.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {selection.stale && (
                                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                                    روش انتخابی قبلی شما برای این مرسوله دیگر در دسترس نیست؛
                                    گزینهٔ «{selection.method.name}» اعمال شد.
                                  </p>
                                )}
                                {group.methods.map((m) => {
                                  const active =
                                    selection.kind === "method" && selection.method.id === m.id;
                                  return (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedMethods((prev) => ({
                                          ...prev,
                                          [group.key]: m.id,
                                        }));
                                        setSelectedFor(quoteKey);
                                      }}
                                      className={`flex w-full items-center justify-between rounded-xl border-2 p-3 text-xs font-bold transition-all ${active ? "border-brand bg-brand/5 text-brand" : "border-border-subtle text-ink-secondary"}`}
                                    >
                                      <span>{m.name}</span>
                                      <span className="num">
                                        {m.total_cost === 0
                                          ? "رایگان"
                                          : `${formatPrice(m.total_cost)} تومان`}
                                        {m.estimated_days > 0 && ` — ${m.estimated_days} روز`}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
                {/* delivery slot per UX doc (line 456: انتخاب بازه زمانی تحویل) */}
                <div className="mt-4">
                  <label className="mb-2 block text-right text-sm text-ink-secondary">بازه تحویل :</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[["صبح ۹ تا ۱۲", "09-12"], ["ظهر ۱۲ تا ۱۷", "12-17"], ["هر زمان", "any"]].map(([label, val]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSlot(val)}
                        className={`h-11 rounded-xl border-2 text-xs font-bold transition-all ${slot === val ? "border-brand bg-brand/5 text-brand" : "border-border-subtle text-ink-secondary"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!receiver.trim() || !address.trim() || !isValidIranMobile(phone)) {
                      setError("نام، شماره همراه معتبر و آدرس را کامل کنید");
                      return;
                    }
                    if (legacyLines.length > 0) {
                      setError("سبد شما از نسخهٔ قبلی سایت است؛ لطفاً صفحه را دوباره بارگذاری کنید");
                      return;
                    }
                    if (!currentQuote) {
                      setError("هزینه ارسال هنوز محاسبه نشده است؛ چند لحظه صبر کنید");
                      return;
                    }
                    if (groups.length === 0 || hasUnavailableGroup) {
                      setError("یک روش ارسال معتبر برای شهر انتخابی وجود ندارد");
                      return;
                    }
                    setError(null);
                    setStep("payment");
                  }}
                  className="mt-5 h-12 w-full rounded-2xl bg-brand font-bold text-white hover:bg-brand-dark md:w-64"
                >
                  تایید و ادامه ←
                </button>
              </div>
            )}

            {/* ── STEP 2: payment gateway ── */}
            {step === "payment" && (
              <div className="rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:p-6">
                <h2 className="mb-4 text-right text-base font-bold text-ink">درگاه پرداخت</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([
                    ["zarinpal", "زرین‌پال", "/images/footer/enamad.png"],
                    ["zibal", "زیبال", "/images/footer/shamad.webp"],
                  ] as const).map(([g, label, img]) => (
                    <button
                      key={g}
                      onClick={() => setGateway(g)}
                      className={cn(
                        "flex items-center justify-between rounded-2xl border-2 p-4 transition-all",
                        gateway === g
                          ? "border-brand bg-brand/5"
                          : "border-border-subtle hover:border-brand/40",
                      )}
                    >
                      <span className="text-sm font-bold text-ink">{label}</span>
                      <Image src={img} alt={label} width={40} height={40} className="size-10 rounded-lg object-contain" />
                    </button>
                  ))}
                </div>

                {/* shipping summary */}
                <div className="mt-5 space-y-2 rounded-xl bg-surface-muted p-4 text-sm text-ink-secondary">
                  <p>
                    گیرنده: <span className="font-bold text-ink">{receiver}</span> —{" "}
                    <span className="num" dir="ltr">{phone}</span>
                  </p>
                  <p>{city} — {address}</p>
                </div>

                {groups.length > 0 && (
                  <div className="mt-3 space-y-1.5 rounded-xl bg-surface-muted p-4 text-xs text-ink-secondary">
                    <p className="font-bold text-ink">روش ارسال مرسوله‌ها</p>
                    {groups.map((group) => {
                      const selection = selections[group.key];
                      return (
                        <div
                          key={group.key}
                          className="flex flex-wrap items-center justify-between gap-2"
                        >
                          <span>{group.supplier_name ?? "فروشنده"}</span>
                          {selection.kind === "method" ? (
                            <span className="num">
                              {selection.method.name} —{" "}
                              {selection.cost === 0
                                ? "رایگان"
                                : `${formatPrice(selection.cost)} تومان`}
                            </span>
                          ) : selection.kind === "quote" ? (
                            <span className="font-bold text-amber-700">
                              استعلام کرایه (پرداخت جداگانه)
                            </span>
                          ) : (
                            <span className="text-danger">در دسترس نیست</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {error && <p className="mt-3 text-sm text-danger">{error}</p>}

                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => setStep("address")}
                    className="h-12 rounded-2xl bg-field px-6 text-sm font-bold text-ink-secondary"
                  >
                    → ویرایش اطلاعات
                  </button>
                  <button
                    onClick={submitOrder}
                    disabled={busy}
                    className="h-12 flex-1 rounded-2xl bg-success font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {busy ? "در حال اتصال به درگاه..." : `پرداخت ${formatPrice(payable)} تومان`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── sidebar: summary ── */}
          <aside className="space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <h3 className="mb-3 text-sm font-bold text-ink">کالاهای سفارش</h3>
              <div className="mb-3 max-h-56 space-y-2 overflow-y-auto pl-1">
                {lines.map((l) => (
                  <div key={lineKey(l)} className="flex items-center justify-between text-xs">
                    <span className="num text-ink-secondary">
                      {l.qty} × {formatPrice(l.price)}
                    </span>
                    <span className="line-clamp-1 font-medium text-ink">{l.title}</span>
                  </div>
                ))}
              </div>
              <hr className="border-border-subtle/60" />
              <dl className="mt-3 space-y-2 text-sm">
                <Row label="جمع کالاها" value={`${formatPrice(total())} تومان`} />
                {discount > 0 && (
                  <Row label="تخفیف" value={`${formatPrice(discount)}− تومان`} tone="text-success" />
                )}
                <Row
                  label="هزینه ارسال"
                  value={
                    !currentQuote
                      ? "—"
                      : hasUnavailableGroup
                        ? "نامشخص"
                        : hasQuoteGroup
                          ? shipping > 0
                            ? `${formatPrice(shipping)} تومان + استعلام`
                            : "استعلام کرایه بعداً"
                          : shipping === 0
                            ? "رایگان"
                            : `${formatPrice(shipping)} تومان`
                  }
                />
                <div className="border-t border-dashed border-brand/40 pt-2">
                  <Row label="قابل پرداخت" value={`${formatPrice(payable)} تومان`} bold />
                </div>
              </dl>
              {hasQuoteGroup && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                  کرایهٔ باربری مرسوله‌های استعلامی پس از اعلام فروشنده از طریق لینک پرداخت
                  جداگانه در صفحهٔ سفارش قابل پرداخت است.
                </p>
              )}
            </div>

            {/* coupon */}
            <div className="rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <h3 className="mb-3 text-sm font-bold text-ink">کد تخفیف</h3>
              <div className="flex gap-2">
                <input
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="کد تخفیف"
                  className="h-11 flex-1 rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand"
                />
                <button
                  onClick={applyCoupon}
                  className="h-11 rounded-xl bg-field px-4 text-xs font-bold text-brand hover:bg-surface-lavender"
                >
                  اعمال
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/** دکمهٔ انتخاب دوتایی (آسانسور دارد/ندارد، درب منزل/پایین) */
function ChoiceButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-14 rounded-2xl text-sm font-bold transition-colors",
        active ? "bg-brand text-white" : "bg-field text-ink-secondary",
      )}
    >
      {children}
    </button>
  );
}

function Row({
  label,
  value,
  bold,
  tone,
}: {
  label: string;
  value: string;
  bold?: boolean;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn("num font-bold", bold ? "text-brand text-base" : tone ?? "text-ink")}>
        {value}
      </span>
      <span className="text-ink-secondary">{label}</span>
    </div>
  );
}
