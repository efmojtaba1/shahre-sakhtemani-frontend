import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "پیگیری سفارش | شهر ساختمانی",
  description: "پیگیری و مشاهده وضعیت سفارش کالا — ویدیو و متن راهنما",
};

/** پیگیری سفارش: ویدیو + متن + فرم شماره سفارش (doc line 177). */
export default function TrackPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl text-primary md:text-3xl">پیگیری سفارش کالا</h1>

      {/* ویدیو راهنما */}
      <div className="relative mb-6 flex h-56 items-center justify-center overflow-hidden rounded-2xl bg-[#3d4a6b] md:h-72">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/001.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <button className="relative flex size-16 items-center justify-center rounded-full bg-white/25 backdrop-blur transition-transform hover:scale-110" aria-label="پخش ویدیو">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7L8 5z" /></svg>
        </button>
        <span className="absolute bottom-4 right-6 text-sm font-bold text-white">ویدیو آموزش پیگیری سفارش</span>
      </div>

      {/* متن مراحل */}
      <section className="mb-6 rounded-2xl bg-white p-6 shadow-[var(--shadow-card)]">
        <h2 className="mb-3 text-base font-bold text-ink">سفارش شما چه مراحلی را طی می‌کند؟</h2>
        <ol className="list-inside list-decimal space-y-2 text-sm leading-7 text-ink-secondary">
          <li>ثبت سفارش و پرداخت (یا ثبت درخواست خرید اعتباری)</li>
          <li>تماس کارشناس شهر ساختمانی برای هماهنگی</li>
          <li>تامین کالا از کارخانه / انبار</li>
          <li>هماهنگی باربری و اعلام بار</li>
          <li>ارسال و تحویل در محل پروژه شما</li>
        </ol>
        <p className="mt-3 text-xs text-ink-muted">
          پس از هر مرحله، پیامک اطلاع‌رسانی برای شما ارسال می‌شود.
        </p>
      </section>

      {/* فرم پیگیری سریع */}
      <section className="rounded-2xl bg-white p-6 shadow-[var(--shadow-card)]">
        <h2 className="mb-4 text-base font-bold text-ink">پیگیری سریع</h2>
        <div className="flex gap-3">
          <input
            placeholder="شماره سفارش (مثلاً ORD-1025)"
            className="num h-12 flex-1 rounded-xl bg-field px-4 text-sm outline-none"
          />
          <Link
            href="/account/orders"
            className="flex h-12 items-center rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-dark"
          >
            مشاهده سفارش‌های من
          </Link>
        </div>
      </section>
    </div>
  );
}
