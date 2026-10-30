"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";

/**
 * Footer per Home.png (exact):
 * 1) «در تماس باشیم» bar — messenger icons right, phone + address left (navy bg #34328f→)
 * 2) map card + 3 map buttons (مسیریابی با نشان / سفر با گوگل‌مپ / مسیریابی با بلاد)
 * 3) دسترسی سریع — 3 columns of links
 * 4) trust logos row (4 white cards)
 * 5) copyright + طراحی و توسعه
 *
 * روی پنل ادمین رندر نمی‌شود — غیر مرتبط با خرید و باعث می‌شود لبهٔ پایینی
 * فرم‌ها از سایدبار پایین‌تر برود (صفحهٔ پنل بلندتر از viewport می‌شود).
 */

const QUICK_LINKS: [string, string][] = [
  ["خرید سیمان", "/products?category=سیمان"],
  ["خرید گچ", "/products?category=گچ"],
  ["خرید آجر", "/products?category=آجر"],
  ["خرید سفال", "/products?category=سفال"],
  ["خرید هبلکس", "/products?category=هبلکس"],
  ["خرید ابزارآلات", "/products?category=ابزار"],
];

const STORE_LINKS: [string, string][] = [
  ["فروشگاه", "/products"],
  ["مجازات", "/"],
  ["خرید اعتباری", "/credit"],
  ["رهگیری سفارش", "/account/orders"],
  ["ثبت نام فوریشنده", "/supplier/register"],
  ["درباره ما", "/"],
  ["تماس با ما", "/"],
];

const GUIDE_LINKS: [string, string][] = [
  ["نکات مهم مروج خرید سیمان", "/"],
  ["چرا سیمان تیپ یک مخلوط", "/"],
  ["بتن چیست و چه کاربردهایی دارد", "/"],
  ["ساختمان سازی اقتصادی", "/"],
  ["نقش میلگرد در ساخت و ساز", "/"],
  ["چگونه آهک استفاده کنیم", "/"],
  ["زمین استفاده از بتن و ...", "/"],
];

export function Footer() {
  const { t } = useI18n();
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="bg-gradient-to-b from-header-from to-[#1a1950] text-white">
      <div className="md:mx-auto md:max-w-[1440px] px-5 pb-8 pt-8">
        {/* ── 1) در تماس باشیم ── */}
        <div className="mb-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            {/* messengers (right in RTL = first in DOM) */}
            <div className="flex items-center gap-4">
              <a href="https://t.me/" aria-label="تلگرام" className="transition-transform hover:scale-110">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/footer/telegram.png" alt="تلگرام" loading="lazy" className="size-8 object-contain" />
              </a>
              <a href="https://instagram.com/" aria-label="اینستاگرام" className="transition-transform hover:scale-110">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/footer/instagram-logo-3.png" alt="اینستاگرام" loading="lazy" className="size-8 object-contain" />
              </a>
              <a href="https://wa.me/" aria-label="واتساپ" className="flex size-8 items-center justify-center rounded-full bg-[#25D366] transition-transform hover:scale-110">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff">
                  <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5.1-1.3A10 10 0 1012 2zm5 13.9c-.2.6-1.2 1.1-1.7 1.2-.4 0-1 .1-1.6-.1a13 13 0 01-5.7-5c-.4-.7-.9-1.6-.9-2.5 0-.9.5-1.3.6-1.5.2-.2.4-.3.6-.3h.5c.1 0 .3-.1.5.4l.7 1.7c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.7-.1l1-1.1c.2-.3.4-.2.7-.1l1.6.8c.3.1.5.2.5.4 0 .1 0 .7-.3 1.3z" />
                </svg>
              </a>
            </div>
            <h3 className="text-lg font-bold">{t.contactUs}</h3>
          </div>

          <div className="space-y-2 text-sm text-white/85">
            <p className="flex items-center justify-start gap-2" dir="ltr">
              <span className="num">09198808798</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="rotate-0">
                <path d="M6.6 10.8a15.5 15.5 0 006.6 6.6l2.2-2.2a1 1 0 011-.2 11 11 0 003.5.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.4a1 1 0 011 1 11 11 0 00.6 3.5 1 1 0 01-.2 1l-2.2 2.3z" />
              </svg>
            </p>
            <p className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a7 7 0 00-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5.5z" />
              </svg>
              دفتر فروش : تهران ، ریا گنیم - الرد - نبش مهستان پاک 244
            </p>
          </div>
        </div>

        {/* ── 2) map + buttons ── */}
        <div className="mb-8 overflow-hidden rounded-2xl">
          <div className="relative h-64 bg-[#e8ecef] md:h-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/map.png"
              alt="نقشه دفتر فروش"
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 bg-white p-2">
            {[
              ["/images/footer/neshan.webp", "مسیریابی با نشان"],
              ["/images/footer/google_map.webp", "سفر با گوگل‌مپ"],
              ["/images/footer/balad.webp", "مسیریابی با بلاد"],
            ].map(([icon, label]) => (
              <a
                key={label}
                href="https://maps.google.com/?q=تهران"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg bg-surface-muted py-2.5 text-[11px] font-bold text-ink-secondary transition-colors hover:bg-field"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={icon} alt="" loading="lazy" className="size-5 rounded object-contain" />
                {label}
              </a>
            ))}
          </div>
        </div>

        {/* ── 3) دسترسی سریع — 3 columns ── */}
        <div className="mb-8">
          <h3 className="mb-5 text-center text-lg font-bold">{t.quickLinks}</h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 text-sm sm:grid-cols-3">
            <FooterCol links={QUICK_LINKS} />
            <FooterCol links={STORE_LINKS} />
            <FooterCol links={GUIDE_LINKS} className="col-span-2 sm:col-span-1" />
          </div>
        </div>

        {/* ── 4) trust logos ── */}
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["/images/footer/enamad.png", "نماد اعتماد الکترونیکی"],
            ["/images/footer/shamad.webp", "نماد ساماندهی"],
            ["/images/footer/majazi.webp", "نماد مجازی"],
            ["/images/footer/iran.webp", "اتحادیه"],
          ].map(([src, alt]) => (
            <div
              key={alt}
              className="flex h-24 items-center justify-center rounded-xl bg-white p-3 transition-transform hover:scale-[1.02]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={alt} className="max-h-full object-contain" loading="lazy" />
            </div>
          ))}
        </div>

        {/* ── 5) copyright ── */}
        <div className="space-y-1 border-t border-white/10 pt-5 text-center text-xs text-white/70">
          <p className="flex items-center justify-center gap-1.5">
            <span className="inline-block size-3 rounded-full border border-white/60 text-[9px] leading-3">©</span>
            {t.rights}
          </p>
          <p>طراحی و توسعه : تیم برنامه نویسی پارلماتیک</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  links,
  className,
}: {
  links: [string, string][];
  className?: string;
}) {
  return (
    <ul className={`space-y-3 ${className ?? ""}`}>
      {links.map(([label, href]) => (
        <li key={label}>
          <Link href={href} className="text-white/85 transition-colors hover:text-accent">
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
