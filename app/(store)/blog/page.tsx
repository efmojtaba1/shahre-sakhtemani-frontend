import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { type BlogPost } from "@/lib/api/products";
import { serverApi } from "@/lib/api/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { articleContentExcerpt } from "@/lib/article-content";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "مجله مصالح و ساخت‌وساز | آموزش‌های تخصصی",
  description:
    "مجله شهر ساختمانی — راهنمای خرید سیمان و گچ، علل ترک بتن، انواع سفال و آجر و نکات اجرایی به قلم کارشناسان",
  alternates: { canonical: "/blog" },
};

/**
 * «مجله شهر ساختمانی» — redesign modeled on bonmano.com/blog:
 * hero title + category icon-chips carousel + tabs (آخرین/محبوب‌ترین)
 * + post-card grid (date chip on image, title, 2-line excerpt, arrow).
 */

const CATEGORIES = [
  { icon: "🧱", label: "مصالح سفت‌کاری", href: "/blog" },
  { icon: "🪨", label: "سیمان و بتن", href: "/blog" },
  { icon: "🖌️", label: "گچ و نازک‌کاری", href: "/blog" },
  { icon: "🧊", label: "سفال و بلوک", href: "/blog" },
  { icon: "🚚", label: "حمل و ارسال", href: "/blog" },
  { icon: "📋", label: "خرید اعتباری", href: "/credit" },
  { icon: "🚢", label: "صادرات", href: "/export" },
  { icon: "📰", label: "اخبار ما", href: "/blog" },
];

const FALLBACK: (BlogPost & { excerpt?: string; date?: string; popular?: boolean })[] = [
  { id: -1, title: "چرا بتن ترک می‌خورد؟ علل و راهکارها", image: "/images/articles/crack-concrete-1024x576.jpg", excerpt: "ترک‌های بتن معمولاً به‌خاطر جمع‌شدگی، گیرش سریع یا عمل‌آوری ناکافی رخ می‌دهند. با این راهکارها عمر سازه چند برابر می‌شود...", date: "۱۶ شهریور ۱۴۰۵", popular: true },
  { id: -2, title: "سیمان تیپ ۲ یا تیپ ۵؟ کدام برای پروژه شما؟", image: "/images/articles/Cement.jpg", excerpt: "انتخاب اشتباه عیار سیمان یعنی هزینه بیشتر و دوام کمتر. تفاوت تیپ ۲، تیپ ۵ و پوزولانی را در ۵ دقیقه بشناسید...", date: "۱۲ شهریور ۱۴۰۵", popular: true },
  { id: -3, title: "اجرای بتن مگر — نکات اجرایی", image: "/images/articles/001.jpg", excerpt: "بتن مگر لایه نظافتی زیر فونداسیون است؛ اما همین لایه ساده اگر درست اجرا نشود، نشست سازه را رقم می‌زند...", date: "۰۸ شهریور ۱۴۰۵" },
  { id: -4, title: "سفال تیغه ۱۰ فوم‌دار یا بدون فوم؟", image: "/images/articles/بتن-مگر-چیست؟-ostovarsazan.com_.jpg", excerpt: "عایق‌بندی صوتی، وزن دیوار و هزینه اجرا — مقایسه کامل دو نوع سفال پرکاربرد پارتیشن...", date: "۰۱ شهریور ۱۴۰۵" },
  { id: -5, title: "قیمت روز سیمان چگونه تعیین می‌شود؟", image: "/images/articles/Cement.jpg", excerpt: "از نرخ بورس کالا تا کارخانه؛ زنجیره قیمت‌گذاری سیمان را بشناسید تا در خرید عمده فریب نخورید...", date: "۲۸ مرداد ۱۴۰۵", popular: true },
  { id: -6, title: "گچ روکار یا زیرکار؟ ترتیب صحیح گچ‌کاری", image: "/images/articles/crack-concrete-1024x576.jpg", excerpt: "دو لایه، دو نقش متفاوت — اگر ترتیب و ضخامت را رعایت نکنید دیوار ترک می‌خورد...", date: "۲۰ مرداد ۱۴۰۵" },
];

// ISR — لیست مجله هر ۵ دقیقه از بک‌اند تازه می‌شود
export const revalidate = 300;

export default async function BlogPage() {
  const res = await serverApi<{ data: BlogPost[] }>("/shop/posts?per_page=12", 300);
  const fetched = res?.data ?? [];
  // نگاشت فیلدهای PostResource به شکل کارت‌ها: image_url→image، content→excerpt
  const posts = fetched.map((p) => ({
    ...p,
    image: p.image_url ?? p.image ?? null,
    excerpt:
      p.excerpt ??
      (p.content ? articleContentExcerpt(p.content, 140) || undefined : undefined),
    date: p.created_at_jalali ?? p.date,
  }));

  const items = (posts.length ? posts : FALLBACK) as (BlogPost & {
    excerpt?: string;
    date?: string;
    popular?: boolean;
  })[];

  const latest = items;
  const [featured, ...rest] = latest;

  return (
    <div className="min-h-dvh bg-surface-muted">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "خانه", href: "/" },
          { name: "مجله", href: "/blog" },
        ])}
      />
      <SiteHeader />

      {/* ── Hero «مجله شهر ساختمانی» ── */}
      <section className="bg-gradient-to-b from-header-from to-header-to py-10 text-white md:py-14">
        <div className="md:mx-auto md:max-w-[1280px] px-4 text-center">
          <h1 className="font-display text-3xl md:text-5xl">مجله شهر ساختمانی</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 opacity-90 md:text-base">
            آموزش‌های تخصصی مصالح، نکات اجرایی و اخبار صنعت ساختمان — به قلم کارشناسان
            شهر ساختمانی
          </p>

          {/* category chips — bonmano feature3-item style */}
          <div className="mt-8 flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] md:flex-wrap md:justify-center [&::-webkit-scrollbar]:hidden">
            {CATEGORIES.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                className="group flex w-20 shrink-0 flex-col items-center gap-2 md:w-24"
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-white/10 text-2xl backdrop-blur transition-all group-hover:scale-105 group-hover:bg-white/20 md:size-16">
                  {c.icon}
                </span>
                <span className="text-[10px] leading-4 opacity-90 md:text-xs">{c.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="md:mx-auto md:max-w-[1280px] px-4 py-8">
        {/* ── featured post (bonmano stretch-blogcard) ── */}
        {featured && (
          <Link
            href={`/blog/${featured.id}`}
            className="group mb-8 grid overflow-hidden rounded-3xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-lg md:grid-cols-2"
          >
            <div className="relative h-52 w-full md:h-full">
              <Image
                src={featured.image ?? "/images/articles/Cement.jpg"}
                alt={featured.title}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center gap-3 p-6 md:p-10">
              <span className="badge-center w-fit rounded-full bg-accent/15 px-3 py-1 text-[11px] font-bold text-accent-dark">
                مقاله ویژه
              </span>
              <h2 className="text-xl font-bold leading-8 text-ink transition-colors group-hover:text-brand md:text-2xl md:leading-10">
                {featured.title}
              </h2>
              {featured.excerpt && (
                <p className="line-clamp-3 text-sm leading-7 text-ink-secondary">
                  {featured.excerpt}
                </p>
              )}
              <span className="mt-1 flex items-center gap-1.5 text-xs font-bold text-brand">
                خواندن مقاله
                <span className="transition-transform group-hover:-translate-x-1">←</span>
              </span>
            </div>
          </Link>
        )}

        {/* ── tabs: آخرین / محبوب‌ترین ── */}
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="badge-center rounded-full bg-brand px-5 py-2 text-xs font-bold text-white">
            آخرین مطالب
          </span>
          <span className="badge-center rounded-full bg-white px-5 py-2 text-xs font-bold text-ink-secondary shadow-sm">
            محبوب‌ترین مطالب
          </span>
        </div>

        {/* ── post cards grid (bonmano post-card) ── */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(rest.length >= 5 ? rest : [...latest].reverse()).slice(0, 6).map((p) => (
            <article
              key={p.id}
              className="group overflow-hidden rounded-3xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-lg"
            >
              {/* image + date chip + arrow (bonmano post-card__img) */}
              <div className="relative h-44 overflow-hidden">
                <Image
                  src={p.image ?? "/images/articles/Cement.jpg"}
                  alt={p.title}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {p.date && (
                  <span className="badge-center absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-ink backdrop-blur">
                    {p.date}
                  </span>
                )}
                <span className="absolute bottom-3 left-3 flex size-9 items-center justify-center rounded-full bg-brand text-white opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100">
                  ←
                </span>
              </div>

              <div className="p-5">
                <h3 className="mb-2 text-[15px] font-bold leading-7 text-ink transition-colors group-hover:text-brand">
                  <Link href={`/blog/${p.id}`}>{p.title}</Link>
                </h3>
                {p.excerpt && (
                  <p className="line-clamp-2 text-xs leading-6 text-ink-secondary">
                    {p.excerpt}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* CTA — newsletter style like bonmano footer blog */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-3xl bg-gradient-to-l from-header-from to-brand p-7 text-white md:flex-row">
          <div className="text-center md:text-right">
            <p className="text-lg font-bold">از تخفیف‌ها زودتر باخبر شوید</p>
            <p className="mt-1 text-sm opacity-90">
              هر هفته نکات ساختمانی + قیمت روز مصالح — مستقیم در ایمیل شما
            </p>
          </div>
          <div className="flex w-full max-w-md gap-2">
            <input
              type="email"
              placeholder="آدرس ایمیل شما"
              className="h-12 flex-1 rounded-xl bg-white/95 px-4 text-sm text-ink outline-none placeholder:text-ink-faint"
            />
            <button className="h-12 rounded-xl bg-accent px-6 text-sm font-bold text-ink hover:opacity-90">
              ارسال
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
