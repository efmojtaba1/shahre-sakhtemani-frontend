"use client";

import { useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { cn } from "@/lib/utils";

/**
 * خرید اعتباری per UX doc (lines 79-129) — سیمانو's strength:
 * landing explains the flow: ثبت سفارش اعتباری → تماس اپراتور → استعلام بانک
 * → بارگذاری چک + ضامن → ارسال چک → تایید → اعلام بار.
 * CTA: ورود/ثبت‌نام → انتخاب کالاهای اعتباری.
 */
const STEPS = [
  { icon: "🛒", title: "انتخاب کالا", text: "کالاهایی که نشان «امکان خرید اعتباری» دارند را به سبد اضافه کنید — ثبت سفارش جدا از خرید نقدی." },
  { icon: "📱", title: "ثبت سفارش و پروفایل", text: "با شماره موبایل ثبت‌نام کنید — دو شماره تماس (همراه + ثابت) و آدرس تخلیه بار گرفته می‌شود." },
  { icon: "☎️", title: "تماس اپراتور", text: "کارشناسان ما برای تایید سفارش و راهنمای تکمیل چک با شما تماس می‌گیرند." },
  { icon: "🏦", title: "استعلام بانکی", text: "وضعیت حساب شما از بانک استعلام می‌شود (کد ملی ضروری است — اطلاعات شما محرمانه می‌ماند)." },
  { icon: "🖊", title: "تکمیل چک طبق راهنما", text: "طبق راهنمای تصویری یک‌صفحه‌ای، چک را تکمیل کنید؛ یک ضامن معرفی کنید و اطلاعات ضامن ارسال شود." },
  { icon: "📮", title: "پست چک و تایید نهایی", text: "چک پست می‌شود؛ پس از رسیدن فیزیکی، سفارش تایید و اعلام بار می‌گردد." },
];

const FAQ = [
  ["چه کالاهایی قابل خرید اعتباری هستند؟", "در صفحه محصول و کارت کالاها نشان «خرید اعتباری» دیده می‌شود؛ عمده‌فروشی سیمان، گچ، سفال و کاشی شامل این خدمات است."],
  ["خرید اعتباری و نقدی قاطی می‌شوند؟", "خیر — سفارش اعتباری کاملاً از نقدی جدا است و سبد جداگانه پردازش می‌شود."],
  ["چه مدارکی لازم است؟", "کد ملی، دو شماره تماس، عکس چک صیادی تکمیل‌شده طبق راهنما و اطلاعات ضامن."],
  ["از کجا مطمئن شوم چک و اطلاعات من امن است؟", "استعلام بانکی صرفاً برای اعتبارسنجی سفارش است و اطلاعات نزد شهر ساختمانی محرمانه باقی می‌ماند."],
];

export default function CreditPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />

      {/* hero */}
      <section className="bg-gradient-to-b from-header-from to-header-to py-12 text-white">
        <div className="md:mx-auto md:max-w-[1100px] px-4 text-center">
          <h1 className="font-display text-3xl md:text-5xl">خرید اعتباری مصالح ساختمانی</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 opacity-90 md:text-base md:leading-8">
            کالا را امروز تحویل بگیرید، چک را طبق راهنما تکمیل کنید — خرید عمده سیمان، گچ و
            سفال بدون فشار مالی آنی. فرایند از تماس تا اعلام بار کاملاً شفاف است.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/products" className="rounded-2xl bg-accent px-8 py-3.5 text-sm font-bold text-ink transition-opacity hover:opacity-90">
              شروع خرید اعتباری
            </Link>
            <Link href="/login" className="rounded-2xl border border-white/40 px-8 py-3.5 text-sm font-bold transition-colors hover:bg-white/10">
              ورود | ثبت‌نام
            </Link>
          </div>
        </div>
      </section>

      {/* steps timeline */}
      <div className="md:mx-auto md:max-w-[1100px] px-4 py-10">
        <h2 className="mb-6 text-center text-xl font-bold text-ink-secondary">مراحل خرید اعتباری</h2>
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {STEPS.map((s, i) => (
            <div key={s.title} className="relative flex flex-col items-center gap-2 rounded-2xl bg-white p-5 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <span className="badge-center num absolute -top-3 right-4 flex size-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                {i + 1}
              </span>
              <span className="text-3xl">{s.icon}</span>
              <p className="text-sm font-bold text-ink">{s.title}</p>
              <p className="text-[11px] leading-5 text-ink-secondary">{s.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* video guide note */}
      <div className="md:mx-auto md:max-w-[1100px] px-4 pb-10">
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm md:flex-row">
          <div>
            <p className="font-bold text-ink">🎥 راهنمای ویدیویی تکمیل چک صیادی</p>
            <p className="mt-1 text-sm text-ink-secondary">
              یک صفحه، همه مراحل — چگونه چک را درست بنویسیم و ضامن معرفی کنیم.
            </p>
          </div>
          <button className="rounded-xl bg-field px-6 py-3 text-sm font-bold text-brand hover:bg-surface-lavender">
            تماشای ویدیو راهنما
          </button>
        </div>
      </div>

      {/* FAQ */}
      <div className="md:mx-auto md:max-w-[1100px] px-4">
        <h2 className="mb-4 text-center text-xl font-bold text-ink-secondary">سوالات متداول</h2>
        <div className="space-y-2.5">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between px-5 py-4 text-right text-sm font-bold text-ink"
              >
                {q}
                <span className={cn("text-brand transition-transform", openFaq === i && "rotate-180")}>▾</span>
              </button>
              {openFaq === i && (
                <p className="border-t border-border-subtle/50 px-5 py-4 text-sm leading-7 text-ink-secondary">{a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
