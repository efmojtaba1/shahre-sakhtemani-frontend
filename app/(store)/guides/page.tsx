"use client";

import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import Link from "next/link";

/**
 * راهنمای خرید per UX doc (lines 218-223): all buying guides in one page —
 * هر محصول راهنمای خودش را دارد؛ دکمه راهنما روی کارت به همین صفحه anchor می‌شود.
 */
const GUIDES = [
  {
    id: "cement",
    icon: "🏭",
    title: "راهنمای خرید سیمان",
    intro: "تیپ ۱ (۴۲۵-۱)، تیپ ۲ و تیپ ۵ چه تفاوتی دارند و برای هر سازه کدام درست است؟",
    points: [
      "تیپ ۲: برای کارهای عمومی ساختمان — پی، ستون، تیر؛ حرارت هیدراسیون کمتر",
      "تیپ ۵ (مقاوم سولفات): در خاک‌های مهاجم، فاضلاب و مجاورت دریا",
      "پوزولانی: برای بتن‌ریزی حجیم و مناطق گرم — حرارت کم، مقاومت نهایی بالا",
      "همیشه تاریخ تولید چک کنید — سیمان بیش از ۳ ماه قدرت خود را از دست می‌دهد",
    ],
  },
  {
    id: "plaster",
    icon: "🖌️",
    title: "راهنمای خرید گچ",
    intro: "روکار، زیرکار و گچ‌خاک — هر کدام کجای ساختمان؟",
    points: [
      "زیرکار (گچ شسته/میانی): سطح را می‌کشد و زیرکار صاف می‌شود",
      "روکار (سفید کاری): لایه نهایی نازک با پرداخت — رنگ سفیدتر",
      "گچ‌خاک: مخلوط آماده برای دیوار — کمترین ترک",
      "نگهداری در خشکی مطلق؛ کیسه باز‌شده حداکثر ۱ هفته",
    ],
  },
  {
    id: "wall",
    icon: "🧱",
    title: "راهنمای دیوارچینی",
    intro: "سفال، آجر، بلوک و هبلکس — برای هر دیوار کدام به‌صرفه‌تر است؟",
    points: [
      "سفال تیغه ۱۰ (فوم‌دار): سبک‌تر، عایق‌تر — برای پارتیشن داخلی",
      "بلوک لیکا: مقاومت فشاری بالا برای دیوار باربر",
      "هبلکس: سرعت اجرای بالا + عایق حرارت؛ نیاز به ملات مخصوص",
      "آجر نما: برای نمای بیرونی — سه‌طرفه/پلاک با ملات رنگی",
    ],
  },
  {
    id: "order",
    icon: "🚚",
    title: "راهنمای ارسال و پیگیری سفارش",
    intro: "از لحظه ثبت سفارش تا تخلیه بار — قدم‌به‌قدم.",
    points: [
      "پس از ثبت سفارش، پیامک تایید به شما و اعلام بار به باربری ارسال می‌شود",
      "سفارش‌های عمده با کامیون تک/جفت از کارخانه بارگیری می‌شوند",
      "پیگیری لحظه‌ای در پنل کاربری ← سفارش‌های من",
      "روز تخلیه، نامه/قبض تحویل را با هم چک می‌کنیم",
    ],
  },
];

export default function GuidesPage() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const hash = location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hash مرورگر فقط بعد از mount خواندنی است (به سرور ارسال نمی‌شود؛ خواندن در رندر hydration را می‌شکند)
    if (hash) setActive(hash);
  }, []);

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />
      <div className="md:mx-auto md:max-w-[1100px] px-4 py-6">
        <h1 className="mb-2 text-2xl font-bold text-ink-secondary">راهنمای خرید مصالح</h1>
        <p className="mb-6 max-w-2xl text-sm leading-7 text-ink-secondary">
          قبل از خرید بخوانید — راهنمای تخصصی هر محصول؛ تهیه‌شده توسط کارشناسان شهر ساختمانی.
        </p>

        {/* quick nav */}
        <div className="mb-8 flex flex-wrap gap-2">
          {GUIDES.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              onClick={() => setActive(g.id)}
              className="badge-center rounded-full bg-white px-4 py-2 text-xs font-bold text-ink-secondary shadow-sm transition-colors hover:bg-field hover:text-brand"
            >
              {g.icon} {g.title}
            </a>
          ))}
        </div>

        <div className="space-y-5">
          {GUIDES.map((g) => (
            <section
              key={g.id}
              id={g.id}
              className={`scroll-mt-24 rounded-3xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow ${
                active === g.id ? "ring-2 ring-brand/40" : ""
              }`}
            >
              <div className="mb-4 flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-field text-2xl">
                  {g.icon}
                </span>
                <div>
                  <h2 className="font-bold text-ink">{g.title}</h2>
                  <p className="text-xs text-ink-secondary">{g.intro}</p>
                </div>
              </div>
              <ul className="space-y-2.5">
                {g.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm leading-7 text-ink-secondary">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    {pt}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex gap-2 border-t border-border-subtle/50 pt-4">
                <Link
                  href="/products"
                  className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-dark"
                >
                  مشاهده و خرید
                </Link>
                <Link
                  href="/inquiry"
                  className="rounded-xl bg-field px-5 py-2.5 text-xs font-bold text-brand hover:bg-surface-lavender"
                >
                  استعلام قیمت
                </Link>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
