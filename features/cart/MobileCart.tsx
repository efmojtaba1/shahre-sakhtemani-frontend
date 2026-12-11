"use client";

import { useState } from "react";
import Link from "next/link";
import { useCartStore, lineKey } from "@/stores/cart";
import { api } from "@/lib/api/client";
import { AxiosError } from "axios";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

/**
 * Mobile cart per Figma «card-detail»: gradient navy header with عمده/خورده tabs,
 * items with trash + qty stepper, discount input, اقدام به پرداخت.
 * Phase 2: SINGLE cart source (zustand) — no demo data; CTA → /checkout.
 */
export function MobileCart() {
  const { lines, setQty, remove, total, clear } = useCartStore();
  const [tab, setTab] = useState<"wholesale" | "retail">("wholesale");
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);

  const payable = Math.max(0, total() - discount);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  const applyCoupon = async () => {
    if (!coupon.trim()) {
      setCouponError("کد تخفیف را وارد کنید");
      return;
    }
    setCheckingCoupon(true);
    setCouponError(null);
    setCouponSuccess(null);
    try {
      const res = await api.post("/user/coupons/check", {
        code: coupon.trim(),
        total: total(),
      });
      const body = res.data as { valid?: boolean; discount?: number; message?: string };
      if (body.valid && body.discount) {
        setDiscount(body.discount);
        setCouponSuccess(body.message ?? "کد تخفیف اعمال شد");
      } else {
        setDiscount(0);
        setCouponError(body.message ?? "کد تخفیف نامعتبر است");
      }
    } catch (e) {
      setDiscount(0);
      setCouponError(
        e instanceof AxiosError
          ? (e.response?.data?.message as string ?? "خطا در بررسی کد")
          : "خطا در بررسی کد",
      );
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <div className="min-h-dvh bg-surface-muted pb-24">
      {/* gradient navy header */}
      <header className="bg-gradient-to-b from-header-from to-header-to px-5 pb-5 pt-4 text-white">
        <div className="mb-4 flex items-center justify-between">
          <button className="flex items-center gap-2 text-sm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.5 2.6 4 5.6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.6-4-9s1.5-6.4 4-9z" />
            </svg>
            فارسی
          </button>
          <span className="font-display text-2xl">شهر ساختمانی</span>
        </div>

        {/* search + tabs row */}
        <div className="flex items-center gap-3">
          <div className="flex rounded-full bg-white/95 p-1">
            {(["wholesale", "retail"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-bold transition-colors",
                  tab === t ? "bg-header-from text-white" : "text-header-from",
                )}
              >
                {t === "wholesale" ? "عمده" : "خورده"}
              </button>
            ))}
          </div>
          <div className="flex h-11 flex-1 items-center rounded-full bg-white/95 px-4">
            <span className="flex-1 text-sm text-ink-faint">جست و جوی محصولات عمده...</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" className="text-header-from">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </div>
        </div>
      </header>

      {lines.length === 0 ? (
        /* empty state (Figma Card-Empty) */
        <div className="flex flex-col items-center gap-4 px-6 py-20 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/empty-cart.webp" alt="" className="w-44" />
          <p className="text-lg font-bold text-ink">سبد خرید شما خالی است!</p>
          <p className="text-sm text-ink-secondary">
            محصولات را از فروشگاه اضافه کنید
          </p>
          <Link
            href="/"
            className="mt-2 rounded-xl bg-brand px-8 py-3 text-sm font-bold text-white hover:bg-brand-dark"
          >
            بازگشت به فروشگاه
          </Link>
        </div>
      ) : (
        <div className="space-y-5 px-4 pt-6">
          {/* items card */}
          <section className="rounded-3xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.06)]">
            {lines.map((l) => (
              <div key={lineKey(l)} className="flex gap-3 border-b border-border-subtle/60 p-3 last:border-0">
                <button
                  onClick={() => remove(lineKey(l))}
                  aria-label="حذف"
                  className="self-start p-1 text-ink-secondary hover:text-danger"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M4 7h16M9 7V5h6v2m-8 0l1 13h8l1-13" />
                  </svg>
                </button>

                <div className="flex-1 text-right">
                  <p className="mb-1 text-base font-bold text-ink-secondary">{l.title || "محصول"}</p>
                  <p className="mb-3 text-sm">
                    <span className="text-ink-muted">قیمت : </span>
                    <span className="num font-bold text-success">{formatPrice(l.price)} تومان</span>
                  </p>

                  {/* qty stepper */}
                  <div className="flex items-center gap-2" dir="ltr">
                    <button
                      onClick={() => setQty(lineKey(l), l.qty - 1)}
                      className="flex size-10 items-center justify-center rounded-xl bg-field text-xl text-ink-secondary"
                      aria-label="کاهش"
                    >
                      −
                    </button>
                    <span className="num flex h-10 w-20 items-center justify-center rounded-xl border border-brand/40 bg-white text-lg font-bold">
                      {formatPrice(l.qty)}
                    </span>
                    <button
                      onClick={() => setQty(lineKey(l), l.qty + 1)}
                      className="flex size-10 items-center justify-center rounded-xl bg-field text-xl text-ink-secondary"
                      aria-label="افزایش"
                    >
                      +
                    </button>
                  </div>
                  <span className="mt-1 block text-sm text-ink-secondary">تعداد</span>
                </div>

                <div className="w-24 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={l.image ?? "/images/cement/Saveh-portland-T2.webp"}
                    alt={l.title}
                    loading="lazy"
                    className="h-28 w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            ))}
          </section>

          {/* discount + actions */}
          <section className="space-y-4">
            <input
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
              placeholder="کد تخفیف را وارد کنید"
              className="h-14 w-full rounded-full border border-brand/40 bg-white px-6 text-center text-brand placeholder:text-brand/70 outline-none"
            />
            {couponError && <p className="text-sm text-danger">{couponError}</p>}
            {couponSuccess && <p className="text-sm text-success">{couponSuccess}</p>}
            <button
              onClick={applyCoupon}
              disabled={checkingCoupon}
              className="h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {checkingCoupon ? "در حال بررسی..." : "اعمال کد تخفیف"}
            </button>

            {/* order summary table */}
            <div className="overflow-hidden rounded-2xl border border-dashed border-brand/40">
              <table className="w-full text-sm">
                <thead className="bg-field text-ink-secondary">
                  <tr>
                    <th className="px-3 py-3 font-medium">نام کالا</th>
                    <th className="px-3 py-3 font-medium">فی (تومان)</th>
                    <th className="px-3 py-3 font-medium">تعداد</th>
                    <th className="px-3 py-3 font-medium">جمع (تومان)</th>
                  </tr>
                </thead>
                <tbody className="text-ink-secondary">
                  {lines.map((l) => (
                    <tr key={lineKey(l)} className="border-t border-border-subtle/60 bg-white">
                      <td className="px-3 py-3">{l.title || "—"}</td>
                      <td className="num px-3 py-3">{formatPrice(l.price)}</td>
                      <td className="num px-3 py-3">{formatPrice(l.qty)}</td>
                      <td className="num px-3 py-3 font-bold">{formatPrice(l.price * l.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* totals */}
            <div className="space-y-2 rounded-2xl bg-white p-4 text-sm shadow-sm">
              <div className="flex justify-between text-ink-secondary">
                <span className="num font-bold text-ink">{formatPrice(total())} تومان</span>
                <span>جمع کالاها</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-success">
                  <span className="num font-bold">{formatPrice(discount)}− تومان</span>
                  <span>تخفیف</span>
                </div>
              )}
              <div className="flex justify-between border-t border-dashed border-brand/40 pt-2 text-base">
                <span className="num font-bold text-brand">{formatPrice(payable)} تومان</span>
                <span className="text-ink">قابل پرداخت</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="block h-14 w-full rounded-full bg-success text-center text-lg leading-[3.5rem] font-bold text-white hover:opacity-90"
            >
              اقدام به پرداخت
            </Link>
            <button
              onClick={clear}
              className="h-12 w-full rounded-full text-sm font-bold text-ink-muted hover:text-danger"
            >
              خالی کردن سبد
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
