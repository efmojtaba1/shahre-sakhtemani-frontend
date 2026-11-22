"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/**
 * Two tjpc.ir-style sections (UX doc lines 359-361):
 * 1) ParallaxSection — fixed-attachment background, content scrolls over it,
 *    tinted overlay strip at the bottom (tjpc: :after #27bdff opacity .45 → ours brand navy).
 * 2) CertificatesSection — album-style square cards (image + title overlay bottom)
 *    sitting ON the parallax background, linking to /guides documents.
 */

const PARALLAX_BG = "/images/001.webp"; // کارخانه/بارگیری — از پوشه اسلایدر
const PARALLAX_BG2 = "/images/003.webp";

export function ParallaxSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      // subtle parallax shift of overlay content
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        setOffset((window.innerHeight - rect.top) * 0.08);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      ref={ref}
      className="tj-parallax relative my-8 overflow-hidden"
      style={{ backgroundImage: `url(${PARALLAX_BG})` }}
    >
      {/* tinted overlay (tjpc-style) */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-brand/60" />

      {/* content — moves slightly with scroll */}
      <div
        className="relative z-10 mx-auto flex max-w-[1100px] flex-col items-center px-4 py-20 text-center text-white md:py-28"
        style={{ transform: `translateY(${offset * 0.3}px)` }}
      >
        <span className="badge-center mb-3 rounded-full border border-white/40 bg-white/10 px-4 py-1 text-[11px] font-bold backdrop-blur">
          درباره شهر ساختمانی
        </span>
        <h2 className="font-display text-2xl leading-10 md:text-4xl md:leading-[3rem]">
          بزرگ‌ترین مرجع آنلاین مصالح ساختمانی ایران
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-8 opacity-90 md:text-base">
          شهر ساختمانی با اتصال مستقیم به کارخانه‌های تولیدکننده، حذف واسطه‌ها و قیمت‌گذاری
          شفاف بر پایه بورس کالا، خرید عمده سیمان و مصالح را از کارخانه تا پای پروژه شما
          ساده و مطمئن کرده است — از تهران تا سراسر ایران و بازارهای صادراتی منطقه.
        </p>
        <div className="mt-8 grid grid-cols-3 gap-6 md:gap-12">
          {[
            ["+۵۰", "کارخانه طرف قرارداد"],
            ["+۱۲هزار", "تن تحویل ماهانه"],
            ["+۲,۴۰۰", "مشتری فعال"],
          ].map(([v, l]) => (
            <div key={l}>
              <p className="num font-display text-2xl md:text-4xl">{v}</p>
              <p className="mt-1 text-[11px] opacity-85 md:text-xs">{l}</p>
            </div>
          ))}
        </div>
        <Link
          href="/projects"
          className="mt-9 rounded-2xl border border-white/50 bg-white/10 px-8 py-3 text-sm font-bold backdrop-blur transition-colors hover:bg-white/20"
        >
          مشاهده نمونه‌کارها
        </Link>
      </div>

      {/* bottom colored strip per tjpc :after */}
      <div className="absolute bottom-0 left-0 right-0 z-0 h-40 bg-brand/40" />
    </section>
  );
}

/** گواهینامه‌ها — tjpc album style: square thumbs with bottom title overlay */
export function CertificatesAlbum() {
  const items = [
    { img: "/images/certificates/001.webp", title: "گواهینامه ها", href: "/guides" },
    { img: "/images/certificates/002.jpg", title: "مجوزهای رسمی", href: "/guides" },
    { img: "/images/certificates/003.jpg", title: "استانداردها", href: "/guides" },
    { img: "/images/footer/enamad.png", title: "نماد اعتماد", href: "/" },
    { img: "/images/footer/shamad.webp", title: "ساماندهی", href: "/" },
  ];

  return (
    <section className="md:mx-auto md:max-w-[1440px] px-4 pb-8">
      <div className="mb-5 flex items-center justify-end gap-4">
        <h2 className="text-xl font-bold text-ink-secondary md:text-2xl">گواهینامه ها</h2>
        <span className="hidden h-0.5 w-10 bg-accent md:block" />
      </div>

      <div className="relative rounded-3xl bg-gradient-to-b from-header-from to-brand p-6 md:p-10">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {items.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="group relative block aspect-square overflow-hidden rounded-2xl bg-white shadow-lg transition-transform hover:scale-[1.04]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.img}
                alt={c.title}
                className="h-full w-full object-contain p-3"
                loading="lazy"
              />
              {/* title overlay bottom (tjpc titleOnMedia) */}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-6 text-center text-[11px] font-bold text-white">
                {c.title}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Second parallax band — چندرسانه‌ای/صادرات CTA (tjpc rhythm: two parallax bands) */
export function ParallaxBand() {
  return (
    <section
      className="tj-parallax relative overflow-hidden"

      style={{ backgroundImage: `url(${PARALLAX_BG2})` }}
    >
      <div className="absolute inset-0 bg-header-to/75" />
      <div className="relative z-10 mx-auto flex max-w-[1100px] flex-col items-center gap-5 px-4 py-16 text-center text-white md:py-20">
        <h2 className="font-display text-2xl md:text-3xl">🎬 چندرسانه‌ای شهر ساختمانی</h2>
        <p className="max-w-xl text-sm leading-7 opacity-90">
          ویدیوهای بارگیری، خط تولید کارخانه‌ها و رضایت مشتریان — همه‌چیز شفاف، همه‌چیز واقعی.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/projects" className="rounded-2xl bg-accent px-7 py-3 text-sm font-bold text-ink hover:opacity-90">
            گالری تصاویر
          </Link>
          <Link href="/blog" className="rounded-2xl border border-white/50 px-7 py-3 text-sm font-bold hover:bg-white/10">
            مقالات و اخبار
          </Link>
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-brand/40" />
    </section>
  );
}
