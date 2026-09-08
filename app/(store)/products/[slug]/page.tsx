import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductCardHome } from "@/features/products/ProductCardHome";
import { productsApi, num, type Product } from "@/lib/api/products";
import type { Metadata } from "next";
import { productJsonLd, JsonLd } from "@/lib/seo";
import { formatPrice } from "@/lib/design-tokens";
import Link from "next/link";

/**
 * Single product per product-single.png (exact):
 * navy header → breadcrumb chips (خانه/محصولات/مصالح ساختمانی/مصالح پورتلان/سیمان)
 * → gallery (main right, thumbs left) → title + green price
 * → specs card (یک بسته/نوع/وزن/رده/حداقل سفارش/مقدار/ارسال)
 * → بنفش افزودن به سبد خرید + stepper → ویدیو معرفی → tabs مشخصات/توضیحات/نظرات
 * → محصولات مشابه carousel.
 */
const GALLERY = [
  "/images/cement/Saveh-portland-T2.webp",
  "/images/cement/Tehran-Portland-Tip2.webp",
  "/images/cement/FirouzKoh-Portland-Tip2.webp",
  "/images/cement/Abyek-Portlamd-Tip2.webp",
];

const SPECS: [string, string][] = [
  ["یک بسته", "سیمان"],
  ["نوع", "پاکتی"],
  ["وزن", "۵۰ کیلوگرم"],
  ["رده مقاومت (عیار)", "۴۲۵"],
  ["حداقل مقدار سفارش", "۲۴۰"],
  ["مقدار قابل سفارش", "۲۴۰ ، ۲۴۰ و ۴۸۰"],
  ["ارسال", "۲ تا ۳ روز کاری بعد از ثبت سفارش"],
];

const SPEC_TABLE: [string, string][] = [
  ["استانداردها", "ISIRI-389 , ASTM C150"],
  ["کاربرد ها", "بتن ریزی حجیم، فونداسیون، دیوار چینی، کف ها و رویه های آب و فاضلاب، مصارف ساختمانی"],
  ["ویژگی ها", "حرارت هیدراسیون پایین، مقاومت متوسط در برابر سولفات ها"],
  ["مقاومت فشاری", "۵۲ – ۶۲ مگاپاسکال"],
  ["زمان مخلوط بودن", "۳.۲۵ – ۳.۵"],
  ["زمان گیرش اولیه", "۴۵ – ۴۵ دقیقه"],
  ["واحد فروش", "پاکت"],
  ["تعداد در هر پالت", "۳۰ پاکت"],
  ["محصول کارخانه", "سیمان تهران"],
  ["آدرس کارخانه", "کیلومتر ۸۰ اتوبان تهران- قزوین"],
  ["ویژگی ها", "نها شرکت دارای گواهینامه، تندیس زرین، میخایی، اولین تولید کننده سیمان تیپ ۲ در کشور."],
  ["توضیحات", "بهره‌ترین رویال مصرف ۶۰،۴۹،۴۳،۴۸،۲۴،۴۵،۴۰،۴۲،۳۵،۳۰،۲۵،۲۰،۱۵،۱۰،۵،۲،۱ است."],
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await productsApi.single(slug);
    const p = ((res as { data?: Product }).data ?? (res as Product)) ?? null;
    if (p) {
      return {
        title: p.title,
        description: `${p.title} — قیمت ${num(p.final_price) || num(p.price)} تومان | خرید عمده از شهر ساختمانی با ارسال سریع`,
        alternates: { canonical: `/products/${slug}` },
      };
    }
  } catch {}
  return { title: "محصول | شهر ساختمانی" };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let product: Product | null = null;
  try {
    const res = await productsApi.single(slug);
    product = ((res as { data?: Product }).data ?? (res as Product)) ?? null;
  } catch {
    product = null;
  }

  const title = product?.title ?? "سیمان پورتلند تیپ ۲ تهران";
  const price = num(product?.final_price) || 125_000;

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />
      {product && (
        <JsonLd
          data={productJsonLd({
            title: title,
            final_price: price,
            image: GALLERY[0],
            brand: product.brand ?? null,
            in_stock: product.in_stock ?? true,
          })}
        />
      )}

      <div className="mx-auto max-w-[1280px] px-4">
        {/* breadcrumb chips */}
        <nav className="flex flex-wrap items-center gap-2 py-4 text-xs md:text-sm">
          {["خانه", "محصولات", "مصالح ساختمانی", "مصالح پورتلان", "سیمان"].map((c, i, arr) => (
            <span key={c} className="flex items-center gap-2">
              <Link
                href="/"
                className={`rounded-full px-4 py-1.5 ${
                  i === arr.length - 1
                    ? "bg-field font-bold text-brand"
                    : "bg-white text-ink-secondary shadow-sm"
                }`}
              >
                {c}
              </Link>
              {i < arr.length - 1 && <span className="text-ink-faint">›</span>}
            </span>
          ))}
        </nav>

        {/* title + price row */}
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-3">
            <span className="num text-xl font-bold text-success md:text-2xl">
              {formatPrice(price)} تومان
            </span>
            {/* نقدی/اعتباری جدا نمایش داده می‌شوند (doc line 80, 106) */}
            <span className="num rounded-lg bg-accent/20 px-3 py-1 text-sm font-bold text-accent-dark">
              اعتباری: {formatPrice(Math.round(price * 1.12))} تومان
            </span>
          </div>
          <h1 className="text-xl font-bold text-ink-secondary md:text-2xl">{title}</h1>
        </div>

        {/* gallery + buy box */}
        <div className="grid gap-6 md:grid-cols-[1fr_120px]">
          {/* main image */}
          <div className="flex items-center justify-center rounded-2xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={GALLERY[0]} alt={title} className="max-h-[420px] object-contain" />
          </div>

          {/* thumbs (left in RTL) */}
          <div className="flex gap-3 overflow-x-auto md:flex-col">
            {GALLERY.slice(1).map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                className="size-24 shrink-0 cursor-pointer rounded-xl bg-white object-contain p-1 shadow-sm transition-shadow hover:shadow-md"
              />
            ))}
          </div>
        </div>

        {/* specs card */}
        <div className="mt-4 divide-y divide-border-subtle/70 rounded-2xl bg-white px-6 py-2 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          {SPECS.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between py-3 text-sm">
              <span className="text-ink-secondary">{v}</span>
              <span className="font-bold text-ink">{k} :</span>
            </div>
          ))}
        </div>

        {/* add-to-cart row */}
        <div className="sticky bottom-4 z-30 mt-4 flex items-center gap-4 rounded-2xl bg-white/95 p-3 shadow-lg backdrop-blur md:static md:bg-transparent md:p-0 md:shadow-none">
          <div className="flex items-center gap-2" dir="ltr">
            <button className="flex size-12 items-center justify-center rounded-xl bg-field text-2xl text-ink-secondary">−</button>
            <span className="num flex h-12 w-24 items-center justify-center rounded-xl border border-brand/40 bg-white text-lg font-bold">
              ۲۴۰
            </span>
            <button className="flex size-12 items-center justify-center rounded-xl bg-field text-2xl text-ink-secondary">+</button>
          </div>
          <button className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-base font-bold text-white transition-colors hover:bg-brand-dark">
            افزودن به سبد خرید
            <span className="text-xl">+</span>
          </button>
        </div>

        {/* intro video */}
        <div className="mt-6 overflow-hidden rounded-2xl shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <div className="relative flex h-56 items-center justify-center bg-[#3d4a6b] md:h-72">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/001.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
            <button className="relative flex size-16 items-center justify-center rounded-full bg-white/25 backdrop-blur transition-transform hover:scale-110">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7L8 5z" /></svg>
            </button>
            <span className="absolute bottom-4 right-6 text-sm font-bold text-white">ویدیو معرفی</span>
          </div>
        </div>

        {/* راهنمای خرید محصول (doc line 221) — anchor هدف دکمه کارت */}
        <div id="product-guide" className="mt-6 rounded-2xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <h2 className="mb-4 text-lg font-bold text-ink-secondary">راهنمای خرید این محصول</h2>
          <ol className="space-y-3 text-sm leading-7 text-ink-secondary">
            <li>۱. تعداد موردنظر را با توجه به سقف قابل سفارش کارخانه انتخاب کنید.</li>
            <li>۲. خرید عمده و خورده جداگانه قیمت‌گذاری می‌شود؛ نوع خرید را در سبد انتخاب کنید.</li>
            <li>۳. پس از ثبت سفارش، کارشناسان ما برای هماهنگی بارگیری تماس می‌گیرند.</li>
            <li>۴. امکان پرداخت نقدی (درگاه بانکی) یا اعتباری (چک — پس از استعلام) وجود دارد.</li>
            <li>۵. زمان بارگیری و ارسال پس از تایید پرداخت پیامک می‌شود.</li>
          </ol>
        </div>

        {/* tabs */}
        <div className="mt-6 rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <div className="flex justify-end gap-2 border-b border-border-subtle p-3">
            {["نظرات کاربران", "توضیحات", "مشخصات"].map((t, i) => (
              <span
                key={t}
                className={`cursor-pointer rounded-lg px-4 py-2 text-sm ${
                  i === 2 ? "bg-field font-bold text-brand" : "text-ink-secondary"
                }`}
              >
                {t}
              </span>
            ))}
          </div>
          <div className="divide-y divide-border-subtle/70 px-6 py-2">
            {SPEC_TABLE.map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-6 py-3 text-sm leading-6">
                <span className="text-left text-ink-secondary">{v}</span>
                <span className="shrink-0 font-bold text-ink">{k} :</span>
              </div>
            ))}
          </div>
        </div>

        {/* نظرات کاربران — ثبت دیدگاه فقط پس از خرید تاییدشده (doc line 432) */}
        <div className="mt-4 rounded-2xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <h2 className="mb-4 text-lg font-bold text-ink-secondary">نظرات کاربران</h2>
          <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm leading-6 text-ink-muted">
            🔒 ثبت دیدگاه فقط برای خریداران تاییدشده این محصول فعال می‌شود — پس از تحویل سفارش، از پنل کاربری می‌توانید نظر خود را ثبت کنید.
          </p>
        </div>

        {/* محصولات مشابه */}
        <div className="mb-4 mt-8 flex items-center justify-end gap-4">
          <h2 className="text-lg font-bold text-ink-secondary md:text-xl">محصولات مشابه</h2>
          <div className="flex gap-2" dir="ltr">
            <button className="flex size-9 items-center justify-center rounded-full border border-ink-faint/50 text-ink-secondary">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5l7 7-7 7" /></svg>
            </button>
            <button className="flex size-9 items-center justify-center rounded-full border border-ink-faint/50 text-ink-secondary">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {GALLERY.map((src, i) => (
            <ProductCardHome
              key={src}
              product={{
                id: i + 100,
                slug: `similar-${i}`,
                title: i % 2 ? "سیمان پورتلند تیپ ۲ ساوه" : "سیمان پورتلند تیپ ۳ ساوه",
                price: 145_000,
                final_price: 125_000,
                discount_percent: 12,
                rating: 4,
                in_stock: true,
                image: src,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
