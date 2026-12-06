"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import type { Banner } from "@/types/models";

/**
 * Hero slider — auto-advances every 5s with fade transition,
 * swipeable on touch, dots + arrows.
 * اگر بنر main_slider از بک‌اند آمده باشد همان‌ها نمایش داده می‌شوند؛
 * وگرنه اسلایدهای استاتیک قبلی به‌عنوان fallback می‌مانند.
 */
interface Slide {
  image: string | null;
  title: string;
  text: string;
  buttonText: string;
  href: string | null;
}

const FALLBACK_SLIDES: Slide[] = [
  { image: "/images/001.webp", title: "شهر ساختمانی", text: "لوازم ابپسوم متن ساختگی با تولید سادگی نامفهوم از صنعت چاپ و با استفاده از ...", buttonText: "فروشگاه", href: null },
  { image: "/images/002.webp", title: "خرید عمده سیمان", text: "بهترین قیمت سیمان را از ما بخواهید — تحویل سریع در سراسر کشور", buttonText: "فروشگاه", href: null },
  { image: "/images/003.webp", title: "تامین‌کننده شوید", text: "ثبت آگهی و فروش محصولات خود در شهر ساختمانی", buttonText: "فروشگاه", href: null },
];

function bannerToSlide(banner: Banner): Slide {
  return {
    image: banner.image_url
      ? resolvePublicImageDisplayUrl(uploadedDisplayUrl(banner.image_url))
      : null,
    title: banner.title ?? "",
    text: banner.description ?? "",
    buttonText: banner.button_text ?? "",
    href: banner.button_link ?? null,
  };
}

const AUTOPLAY_MS = 5000;

export function HeroSlider({ banners = [] }: { banners?: Banner[] }) {
  const slides = banners.length ? banners.map(bannerToSlide) : FALLBACK_SLIDES;
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const go = (i: number) => setIndex((i + count) % count);

  useEffect(() => {
    if (count <= 1) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [count]);

  // manual nav resets the autoplay clock
  const manual = (i: number) => {
    go(i);
    if (timer.current) clearInterval(timer.current);
    if (count <= 1) return;
    timer.current = setInterval(() => setIndex((x) => (x + 1) % count), AUTOPLAY_MS);
  };

  return (
    <section className="relative md:mx-auto md:max-w-[1440px] md:px-2 md:pt-2">
      <div
        className="group relative h-[280px] w-full touch-pan-y overflow-hidden bg-black md:h-[440px] md:rounded-2xl"
        onTouchStart={(e) => {
          const x = e.touches[0].clientX;
          const el = e.currentTarget;
          el.ontouchend = (end) => {
            const dx = end.changedTouches[0].clientX - x;
            if (Math.abs(dx) > 40) manual(dx > 0 ? index - 1 : index + 1);
            el.ontouchend = null;
          };
        }}
      >
        {slides.map((s, i) => (
          <div
            key={i}
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              i === index ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {s.image ? (
              <Image
                src={s.image}
                alt={s.title || "بنر"}
                fill
                priority={i === 0}
                sizes="(max-width: 768px) 100vw, 1440px"
                className="absolute inset-0 h-full w-full object-cover opacity-80"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-l from-orange-900 via-ink to-ink" />
            )}
            <div className="absolute inset-0 bg-gradient-to-l from-black/70 via-black/30 to-transparent" />
            <div className="absolute inset-y-0 right-0 flex max-w-md flex-col justify-center gap-3 p-6 text-white md:gap-4 md:p-14">
              {i === 0 ? (
                <h1 className="font-display text-2xl md:text-5xl">{s.title}</h1>
              ) : (
                <p className="font-display text-2xl md:text-5xl">{s.title}</p>
              )}
              {s.text && (
                <p className="text-xs leading-6 opacity-90 md:text-lg md:leading-9">{s.text}</p>
              )}
              {s.buttonText &&
                (s.href ? (
                  <Link
                    href={s.href}
                    className="w-fit rounded-full bg-white/15 px-5 py-2 text-xs font-bold backdrop-blur transition-colors hover:bg-white/25 md:px-6 md:py-2.5 md:text-sm"
                  >
                    {s.buttonText}
                  </Link>
                ) : (
                  <span className="w-fit rounded-full bg-white/15 px-5 py-2 text-xs font-bold backdrop-blur md:px-6 md:py-2.5 md:text-sm">
                    {s.buttonText}
                  </span>
                ))}
            </div>
          </div>
        ))}

        {count > 1 && (
          <>
            {/* arrows (desktop) */}
            <button
              onClick={() => manual(index - 1)}
              aria-label="قبلی"
              className="absolute left-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/30 p-2 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 md:block"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <button
              onClick={() => manual(index + 1)}
              aria-label="بعدی"
              className="absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/30 p-2 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 md:block"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5l7 7-7 7" /></svg>
            </button>

            {/* dots */}
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2" dir="ltr">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => manual(i)}
                  aria-label={`اسلاید ${i + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === index ? "w-6 bg-accent" : "w-1.5 bg-white/40",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
