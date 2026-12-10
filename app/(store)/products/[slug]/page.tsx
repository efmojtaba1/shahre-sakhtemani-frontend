import { SiteHeader } from "@/components/layout/SiteHeader";
import Image from "next/image";
import { ProductBuyBox } from "@/components/organisms/shop/ProductBuyBox";
import { ProductCardHome } from "@/features/products/ProductCardHome";
import { QrImageServer } from "@/components/atoms/QrImage";
import { num, type Product } from "@/lib/api/products";
import { serverApi, serverApiDetailed } from "@/lib/api/server";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { productJsonLd, breadcrumbJsonLd, JsonLd } from "@/lib/seo";
import { formatPrice } from "@/lib/design-tokens";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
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

/** ISR — پوستهٔ صفحهٔ محصول هر ۵ دقیقه بازسازی می‌شود (بک‌اند کند است ~۱s) */
export const revalidate = 300;

/**
 * یک fetch برای metadata + body — serverApi هم در Data Cache کش می‌شود
 * و هم درخواست تکراری هم‌URL را در همان رندر dedupe می‌کند.
 *
 * نکتهٔ Next 16: params مسیرهای داینامیک percent-encoded تحویل داده می‌شود؛
 * encodeURIComponent دوباره روی آن، % را هم انکود می‌کند (%25...) و بک‌اند
 * 404 می‌دهد — اگر اسلاگ از قبل انکود است دست‌نخورده بفرست.
 */
const getProduct = cache((slug: string) => {
  const safe = /%[0-9A-Fa-f]{2}/.test(slug) ? slug : encodeURIComponent(slug);
  return serverApiDetailed<{ data?: Product } | Product>(`/shop/products/${safe}`, 300);
});

const unwrap = (res: { data?: Product } | Product | null): Product | null =>
  ((res as { data?: Product })?.data ?? (res as Product)) ?? null;

/**
 * پیش‌رندر محصولات شناخته‌شده در بیلد + ISR روی‌درخواست برای بقیه —
 * بدون این، روت کاملاً dynamic می‌ماند (no-store) و از کش لبه سرو نمی‌شود.
 * اگر بک‌اند در بیلد در دسترس نبود، خالی برمی‌گردد (همه on-demand).
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const res = await serverApi<{ data?: { slug?: string }[] }>(
    "/shop/products?per_page=200",
    3600,
  );
  const slugs = (res?.data ?? [])
    .map((p) => p?.slug)
    .filter((s): s is string => Boolean(s));
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const res = await getProduct(slug);
  if (res.kind === "not-found") notFound();
  if (res.kind === "error") {
    // خطای گذرای شبکه/۵xx — throw تا ISR نسخه‌ی سالم قبلی را نگه دارد؛
    // notFound() اینجا ۴۰۴ دائمیِ کش‌شده می‌ساخت (کش ISR از دیپلوی رد می‌شود)
    // و Googlebot محصول را دی‌ایندکس می‌کرد.
    throw new Error(`[product] backend unavailable for slug: ${slug}`);
  }
  const p = unwrap(res.data);
  if (p) {
    const t = p.title ?? (p as { name?: string }).name ?? "محصول";
    const price = num(p.final_price) || num(p.price);
    const description = `${t} — قیمت ${price} تومان | خرید عمده از شهر ساختمانی با ارسال سریع`;
    const rawImg = p.image ?? p.main_image ?? null;
    const ogImg = typeof rawImg === "string" ? uploadedDisplayUrl(rawImg) : null;
    return {
      title: t,
      description,
      alternates: { canonical: `/products/${slug}` },
      openGraph: {
        title: t,
        description,
        type: "website",
        images: ogImg ? [{ url: ogImg, alt: t }] : undefined,
      },
    };
  }
  return { title: "جزئیات محصول" };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const res = await getProduct(slug);
  if (res.kind === "not-found") notFound();
  if (res.kind === "error") {
    throw new Error(`[product] backend unavailable for slug: ${slug}`);
  }
  const product = unwrap(res.data);
  // محصول ناموجود/ناشناخته → 404 واقعی (به‌جای صفحهٔ دمو با 200 = soft-404)
  if (!product) notFound();

  const title = product?.title ?? (product as { name?: string } | null)?.name ?? "سیمان پورتلند تیپ ۲ تهران";
  const ps = (product?.price_summary ?? {}) as { currency_toman?: { min_price?: number }; total_quantity?: number; is_available?: boolean };
  const price = num(product?.final_price) || num(ps?.currency_toman?.min_price) || 125_000;
  const stock =
    num(product?.stock) ||
    num(product?.quantity as number | string | undefined) ||
    num(ps?.total_quantity) ||
    (ps?.is_available === false ? 0 : 999);
  const ptype = product?.type === "wholesale" ? ("wholesale" as const) : ("retail" as const);
  /**
   * تنوعِ کلید خرید. سبد/چک‌اوت روی product_variations.id کار می‌کنند، پس باید
   * همان تنوعی را بفرستیم که قیمت و موجودی‌اش نمایش داده می‌شود — نه products.id.
   * `default_variation_id` را بک‌اند در ProductResource می‌دهد (تنوع اصلی یا
   * ارزان‌ترین فعال). اگر نبود، از فهرست variations حدس می‌زنیم.
   */
  const variationsOf = Array.isArray(product?.variations)
    ? (product!.variations as { id?: number; is_active?: boolean }[])
    : [];
  const activeVars = variationsOf.filter((v) => v.is_active !== false && Number(v.id) > 0);
  const variationId =
    num(product?.default_variation_id as number | string | undefined) ||
    Number(activeVars[0]?.id) ||
    0;
  const barcode =
    (product?.barcode as string | null | undefined)?.trim() || null;
  const rawSteps = (product?.wholesale_steps ?? []) as unknown;
  const steps = Array.isArray(rawSteps)
    ? rawSteps.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
    : [];
  const stepMin = steps.length
    ? Math.min(...steps)
    : num(product?.min_order as number | string | undefined) || 1;
  const rawImg = product?.image ?? product?.main_image ?? null;
  const image = typeof rawImg === "string" ? uploadedDisplayUrl(rawImg) : null;
  // متن جایگزین تصویر اصلی از پنل ادمین؛ اگر خالی بود نام محصول
  const imageAlt =
    (product?.main_image_alt as string | null | undefined)?.trim() || title;
  const galleryImgs: string[] = [
    image,
    ...(Array.isArray(product?.gallery)
      ? (product!.gallery as ({ url?: string } | string)[]).map((g) =>
          typeof g === "string" ? uploadedDisplayUrl(g) : uploadedDisplayUrl(g?.url ?? ""),
        )
      : []),
  ].filter((x): x is string => Boolean(x));
  const specs: [string, string][] = [
    ...(ptype === "wholesale"
      ? ([["نوع خرید", "عمده‌فروشی"],
          ["حداقل مقدار سفارش", formatPrice(stepMin)],
          ["مقادیر قابل سفارش", steps.length ? steps.map((s) => formatPrice(s)).join(" ، ") : "—"]] as [string, string][])
      : ([["نوع خرید", "خرده‌فروشی"],
          ["حداقل مقدار سفارش", "۱"]] as [string, string][])),
    ["ارسال", "۲ تا ۳ روز کاری بعد از ثبت سفارش"],
  ];

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />
      {product && (
        <>
          <JsonLd
            data={productJsonLd({
              title: title,
              description:
                (product.description as string | undefined)?.slice(0, 300) ?? null,
              final_price: price,
              image: galleryImgs[0] ?? GALLERY[0],
              brand: product.brand ?? null,
              in_stock: product.in_stock ?? true,
              slug: slug,
              sku: barcode,
            })}
          />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "خانه", href: "/" },
              { name: "محصولات", href: "/products" },
              { name: title, href: `/products/${slug}` },
            ])}
          />
        </>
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
            <div className="relative mx-auto aspect-square w-full max-w-[420px]">
              <Image
                src={galleryImgs[0] ?? GALLERY[0]}
                alt={imageAlt}
                fill
                priority
                sizes="(min-width: 768px) 420px, 100vw"
                className="object-contain"
              />
            </div>
          </div>

          {/* thumbs (left in RTL) */}
          <div className="flex gap-3 overflow-x-auto md:flex-col">
            {galleryImgs.slice(1, 5).map((src) => (
              <Image
                key={src}
                src={src}
                alt=""
                width={96}
                height={96}
                className="size-24 shrink-0 cursor-pointer rounded-xl bg-white object-contain p-1 shadow-sm transition-shadow hover:shadow-md"
              />
            ))}
          </div>
        </div>

        {/* specs card */}
        <div className="mt-4 divide-y divide-border-subtle/70 rounded-2xl bg-white px-6 py-2 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          {specs.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between py-3 text-sm">
              <span className="text-ink-secondary">{v}</span>
              <span className="font-bold text-ink">{k} :</span>
            </div>
          ))}
          {barcode ? (
            <div className="flex items-center justify-between gap-4 py-3">
              <QrImageServer
                value={barcode}
                size={72}
                className="shrink-0 rounded-lg border border-border-subtle bg-white p-1.5"
              />
              <div className="flex flex-col items-end gap-1">
                <span className="text-xs text-ink-faint">بارکد محصول (قابل اسکن)</span>
                <span dir="ltr" className="num font-mono text-sm font-bold text-ink-secondary">
                  {barcode}
                </span>
              </div>
              <span className="font-bold text-ink">بارکد :</span>
            </div>
          ) : null}
        </div>

        {/* add-to-cart row (real: wholesale = step picker ↑↓, retail = qty ±) */}
        <ProductBuyBox
          productId={product?.id ?? 0}
          variationId={variationId}
          slug={slug}
          title={title}
          price={price}
          image={image}
          type={ptype}
          steps={steps}
          stock={stock}
        />

        {/* intro video */}
        <div className="mt-6 overflow-hidden rounded-2xl shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <div className="relative flex h-56 items-center justify-center bg-[#3d4a6b] md:h-72">
            <Image src="/images/001.webp" alt="" fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover opacity-70" />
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
