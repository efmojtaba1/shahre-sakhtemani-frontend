import { SiteHeader } from "@/components/layout/SiteHeader";
import Image from "next/image";
import { HeroSlider } from "@/features/home/HeroSlider";
import { BannerSlot } from "@/features/banners/BannerSlot";
import { fetchBanners } from "@/lib/api/banners";
import { PriceTicker } from "@/features/home/PriceTicker";
import { MaterialCalculator } from "@/features/tools/MaterialCalculator";
import { LoyaltySection } from "@/features/home/LoyaltySection";
import { ParallaxSection, CertificatesAlbum, ParallaxBand } from "@/features/home/ParallaxSections";
import { CategoryRail } from "@/features/home/CategoryRail";
import { MagazineTeaser } from "@/features/home/MagazineTeaser";
import { ProductCardHome } from "@/features/products/ProductCardHome";
import { type Product } from "@/lib/api/products";
import { serverApi } from "@/lib/api/server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "شهر ساختمانی | بازار آنلاین مصالح ساختمانی",
  description:
    "بازار آنلاین مصالح ساختمانی — قیمت روز بورس کالا، خرید اعتباری، صادرات و تحویل سریع. قیمت شفاف، حذف واسطه.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "شهر ساختمانی | خرید عمده سیمان، گچ و مصالح ساختمانی با قیمت کارخانه",
    description:
      "بازار آنلاین مصالح ساختمانی — قیمت روز بورس کالا، خرید اعتباری، صادرات و تحویل سریع. قیمت شفاف، حذف واسطه.",
    url: "/",
    type: "website",
    locale: "fa_IR",
    siteName: "شهر ساختمانی",
    images: [
      {
        url: "/images/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "شهر ساختمانی - خرید مصالح ساختمانی با قیمت کارخانه",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "شهر ساختمانی | خرید عمده سیمان، گچ و مصالح ساختمانی با قیمت کارخانه",
    description:
      "بازار آنلاین مصالح ساختمانی — قیمت روز بورس کالا، خرید اعتباری، صادرات و تحویل سریع.",
    images: ["/images/og-cover.jpg"],
  },
};

/**
 * Home per Home.png (exact):
 * gradient header → dark hero slider (target image, white text, فروشگاه chip, yellow dots)
 * → دسته بندی محصولات on white-brick bg with orange-active card
 * → فروش ویژه (featured banner row) → پرفروش‌ترین‌ها grid (2-col mobile / 4-col desktop)
 * → certificates → مقالات → brands → footer.
 */
export default async function HomePage() {
  // کش ۲ دقیقه‌ای — بک‌اند کند است (~۱s) و هوم پرترافیک‌ترین صفحه است
  const [res, cats, banners] = await Promise.all([
    serverApi<{ data?: Product[] } | Product[]>("/shop/products?per_page=10", 120),
    serverApi<{ data?: { id: number; name?: string; slug?: string }[] }>(
      "/shop/categories",
      600,
    ),
    fetchBanners(undefined, 120),
  ]);
  const sliderBanners = banners.filter((b) => b.type === "main_slider");
  const middleBanners = banners.filter((b) => b.type === "middle_promo");
  const footerBanners = banners.filter((b) => b.type === "footer_banner");
  const fetched = ((res as { data?: Product[] })?.data ?? (res as Product[])) ?? [];
  // فقط فیلدهای مصرفی ProductCardHome به کلاینت سریالایز می‌شود (≈۲۴KB کمتر در RSC payload)
  const products: Product[] = fetched.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    brand: p.brand,
    price: p.price,
    final_price: p.final_price,
    discount_percent: p.discount_percent,
    rating: p.rating,
    in_stock: p.in_stock,
    image: p.image,
    main_image: p.main_image,
    default_variation_id: p.default_variation_id,
    type: p.type,
    barcode: p.barcode,
    wholesale_steps: p.wholesale_steps,
    is_credit_sale: p.is_credit_sale,
  }));
  const railCategories = (cats?.data ?? [])
    .filter((c) => c.slug && c.name)
    .map((c) => ({ id: c.id, name: c.name as string, slug: c.slug as string }));

  const demo: Product[] = products.length
    ? products
    : [
        { id: 1, slug: "saveh-t2", title: "سیمان پورتلند تیپ ۲ ساوه", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Saveh-portland-T2.webp" },
        { id: 2, slug: "tehran-t2", title: "سیمان پورتلند تیپ ۲ تهران", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Tehran-Portland-Tip2.webp" },
        { id: 3, slug: "firouzkooh-t2", title: "سیمان پورتلند تیپ ۲ فیروزکوه", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/FirouzKoh-Portland-Tip2.webp" },
        { id: 4, slug: "abyek-t2", title: "سیمان پورتلند تیپ ۲ آبیک", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Abyek-Portlamd-Tip2.webp" },
        { id: 5, slug: "sofian-t2", title: "سیمان پورتلند تیپ ۲ صفاهان", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Sofian-Portlamd-Tip2.webp" },
        { id: 6, slug: "falleh", title: "سیمان فله", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Siman-Falleh.webp" },
        { id: 7, slug: "abyek-copy", title: "سیمان پورتلند تیپ ۲ آبیک", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Abyek-Portlamd-Tip2 copy.webp" },
        { id: 8, slug: "tehran-copy", title: "سیمان پورتلند تیپ ۲ تهران", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Tehran-Portland-Tip2 copy.webp" },
      ];

  return (
    <div className="min-h-dvh bg-surface-muted">
      <SiteHeader />

      {/* ── Hero slider (autoplay 5s) ── */}
      <HeroSlider banners={sliderBanners} />

      {/* ── قیمت روز بورس کالا ── */}
      <PriceTicker />

      {/* ── دسته بندی محصولات — white brick bg ── */}
      <section className="mx-auto max-w-[1440px] px-4 py-8">
        <div className="mb-6 flex items-center justify-end gap-4">
          <h2 className="text-xl font-bold text-ink-secondary md:text-2xl">دسته بندی محصولات</h2>
          <CarouselArrows />
        </div>
        <CategoryRail categories={railCategories} />
      </section>

      {/* ── لینک‌های ویژه ── */}
      <section className="md:mx-auto md:max-w-[1440px] grid grid-cols-2 gap-3 px-4 pb-6 md:grid-cols-4">
        {[
          ["🧾", "خرید اعتباری", "اول بار، بعد چک", "/credit"],
          ["🚢", "صادرات", "عراق، افغانستان، امارات", "/export"],
          ["📋", "استعلام قیمت", "کالای غیرموجود", "/inquiry"],
          ["🏗️", "نمونه‌کارها", "مسکن ملی و همکاران", "/projects"],
        ].map(([icon, title, sub, href]) => (
          <a key={title} href={href} className="group flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-all hover:shadow-md">
            <span className="flex size-11 items-center justify-center rounded-xl bg-field text-xl">{icon}</span>
            <span>
              <span className="block text-sm font-bold text-ink group-hover:text-brand">{title}</span>
              <span className="block text-[10px] text-ink-muted">{sub}</span>
            </span>
          </a>
        ))}
      </section>

      {/* ── فروش ویژه ── */}
      <section className="mx-auto max-w-[1440px] px-4 pb-8">
        <h2 className="mb-4 text-right text-xl font-bold text-ink-secondary md:text-2xl">فروش ویژه</h2>
        <div className="grid gap-4 rounded-3xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:grid-cols-[300px_1fr]">
          <ProductCardHome product={demo[0]} />
          <div className="hidden flex-col items-center justify-center gap-4 text-center md:flex">
            <p className="text-2xl font-bold text-ink-secondary">بهترین‌های شهر ساختمان با قیمت‌های بی رقیب و ثابت .</p>
            <div className="flex gap-3">
              {["۲۴", "۸", "۳۶", "۵۴"].map((n) => (
                <span key={n} className="flex size-14 items-center justify-center rounded-xl bg-ink text-xl font-bold text-white">
                  {n}
                </span>
              ))}
            </div>
            <div className="flex gap-6 text-xs text-ink-muted">
              <span>روز</span><span>ساعت</span><span>دقیقه</span><span>ثانیه</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── بنر تبلیغاتی وسط صفحه ── */}
      {middleBanners.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 pb-8">
          <BannerSlot banners={middleBanners} />
        </section>
      )}

      {/* ── پرفروش‌ترین‌ها ── */}
      <section className="mx-auto max-w-[1440px] px-4 pb-8">
        <div className="mb-4 flex items-center justify-end gap-4">
          <h2 className="text-xl font-bold text-ink-secondary md:text-2xl">پرفروش ترین‌ها</h2>
          <CarouselArrows />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {demo.slice(1).map((p) => (
            <ProductCardHome key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* ── محاسبه‌گر مصالح ── */}
      <MaterialCalculator />

      {/* ── پارالاکس «درباره» (tjpc-style fixed bg) ── */}
      <ParallaxSection />

      {/* ── گواهینامه‌ها آلبومی روی پارالاکس ── */}
      <CertificatesAlbum />

      {/* ── باشگاه مشتریان ── */}
      <LoyaltySection />
      <MagazineTeaser />

      {/* ── پارالاکس چندرسانه‌ای ── */}
      <ParallaxBand />

      {/* ── بنر پیش‌فوتر ── */}
      {footerBanners.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 pb-8">
          <BannerSlot banners={footerBanners} />
        </section>
      )}

      {/* ── مقالات ── */}
      <section className="mx-auto max-w-[1440px] px-4 pb-8">
        <div className="mb-4 flex items-center justify-end gap-4">
          <h2 className="text-xl font-bold text-ink-secondary md:text-2xl">مقالات</h2>
          <CarouselArrows />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { img: "/images/articles/crack-concrete-1024x576.jpg", title: "چرا بتن ترک می‌خورد؟ علل و راهکارها" },
            { img: "/images/articles/Cement.jpg", title: "بتن چیست و چه انواعی دارد" },
            { img: "/images/articles/001.jpg", title: "اجرای بتن مگر — نکات اجرایی" },
          ].map((a) => (
            <article key={a.title} className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <div className="relative h-44 w-full">
                <Image src={a.img} alt={a.title} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <p className="p-4 text-center text-sm font-bold leading-6 text-ink-secondary">{a.title}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function CarouselArrows() {
  return (
    <div className="flex gap-2" dir="ltr">
      <button className="flex size-9 items-center justify-center rounded-full border border-ink-faint/50 text-ink-secondary hover:bg-surface">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5l7 7-7 7" /></svg>
      </button>
      <button className="flex size-9 items-center justify-center rounded-full border border-ink-faint/50 text-ink-secondary hover:bg-surface">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
    </div>
  );
}
