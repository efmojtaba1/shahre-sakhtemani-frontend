import type { Metadata } from "next";
import Link from "next/link";
import { type BlogPost } from "@/lib/api/products";
import { serverApi, serverApiDetailed } from "@/lib/api/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { notFound } from "next/navigation";
import { articleJsonLd, faqJsonLd, JsonLd } from "@/lib/seo";

/**
 * Article page — bonmano single-post anatomy:
 * H1 → meta row (دسته‌بندی / نویسنده / تاریخ) → hero image → sticky sidebar
 * (آخرین مقالات + banner) → body with H2 sections → FAQ accordion → related posts → CTA.
 */

const DEMO_BODY: Record<string, { excerpt?: string; author?: string; date?: string; body?: string; faqs?: [string, string][] }> = {
  "-1": {
    excerpt: "ترک‌های بتن معمولاً به‌خاطر جمع‌شدگی، گیرش سریع یا عمل‌آوری ناکافی رخ می‌دهند.",
    author: "تیم فنی شهر ساختمانی",
    date: "۱۶ شهریور ۱۴۰۵",
    body: `ترک خوردگی بتن یکی از رایج‌ترین دغدغه‌های پیمانکاران و سازندگان است. در این مقاله علل اصلی و راهکارهای عملی پیشگیری را مرور می‌کنیم.

علل اصلی ترک خوردگی
جمع‌شدگی خمیر سیمان (Shrinkage) در اثر تبخیر سریع آب سطحی — به‌خصوص در هوای گرم و خشک. گیرش سریع در دمای بالا که باعث افت حرارت شدید بین بتن تازه و محیط می‌شود. آرماتورگذاری نامناسب یا پوشش بتنی کمتر از استاندارد. نسبت آب به سیمان بیش از ۰٫۵ که مقاومت را به‌شدت کاهش می‌دهد. و مهم‌تر از همه، عمل‌آوری (Curing) ناکافی — کمتر از ۷ روز مرطوب‌سازی.

راهکارهای پیشگیری
• استفاده از سیمان پوزولانی برای کاهش حرارت هیدراسیون در بتن‌ریزی‌های حجیم
• عمل‌آوری مرطوب حداقل ۷ روز (پاش‌آب، پوشش نایلون یا مواد عمل‌آوری)
• بتن‌ریزی در ساعات خنک روز و استفاده از روان‌کننده‌ها به‌جای آب اضافه
• رعایت فاصله آرماتورها و پوشش بتنی طبق نقشه

سیمان پیشنهادی: پورتلند پوزولانی تیپ ۲ — موجود در فروشگاه شهر ساختمانی با قیمت کارخانه.`,
    faqs: [
      ["ترک مویی بتن خطرناک است؟", "ترک‌های مویی سطحی معمولاً ساختاری نیستند ولی مسیر نفوذ آب و خوردگی آرماتور می‌شوند؛ با پرایمر یا ملات ترمیمی ترمیم شوند."],
      ["چند روز بعد از بتن‌ریزی می‌توان بار گذاشت؟", "به‌طور معمول ۷ روز برای ۷۰٪ مقاومت؛ بارگذاری کامل بعد از ۲۸ روز طبق آزمایش مقاومت فشاری."],
    ],
  },
  "-2": {
    excerpt: "انتخاب اشتباه عیار سیمان یعنی هزینه بیشتر و دوام کمتر.",
    author: "تیم فنی شهر ساختمانی",
    date: "۱۲ شهریور ۱۴۰۵",
    body: `سه تیپ پرکاربرد سیمان در ایران تیپ ۱ (۴۲۵-۱)، تیپ ۲ و تیپ ۵ هستند و انتخاب اشتباه بین آن‌ها هم هزینه را بالا می‌برد و هم دوام سازه را کم می‌کند.

تیپ ۲ — انتخاب کارهای عمومی
حرارت هیدراسیون متعادل؛ مناسب پی، ستون، تیر و سقف در اقلیم معتدل. حدود ۷۰٪ مصرف ایران.

تیپ ۵ — مقاوم در برابر سولفات‌ها
برای خاک‌های مهاجم، فاضلاب، مجاورت دریا و تصفیه‌خانه‌ها. گران‌تر اما در محیط سولفاته چند برابر ماندگارتر.

پوزولانی — برای بتن‌ریزی حجیم
حرارت کم + مقاومت نهایی بالا؛ عالی برای سدها و فونداسیون‌های بزرگ، ولی گیرش اولیه کندتر.

قانون سرانگشتی: هرچه محیط خورنده‌تر، تیپ مقاوم‌تر. قیمت روز همه تیپ‌ها در بالای همین سایت بروزرسانی می‌شود.`,
    faqs: [
      ["تیپ ۲ جای تیپ ۵ را می‌گیرد؟", "در محیط معمولی بله؛ ولی در تماس با سولفات (فاضلاب، آب دریا، خاک گچی) تیپ ۵ الزامی است."],
    ],
  },
  "-3": {
    excerpt: "بتن مگر لایه نظافتی زیر فونداسیون است؛ اگر درست اجرا نشود نشست می‌آورد.",
    author: "تیم فنی شهر ساختمانی",
    date: "۰۸ شهریور ۱۴۰۵",
    body: `بتن مگر (بتن نظافت) لایه ۵ تا ۱۰ سانتی‌متری زیر فونداسیون است که سطح کار را صاف، تمیز و عایق رطوبتی می‌کند.

مخلوط متداول
۱۵۰ تا ۲۰۰ کیلوگرم سیمان در هر مترمکعب (۳-۴ کیسه) + ماسه شسته یا شن ۰-۱۹. عیار کم است چون نقش سازه‌ای ندارد.

نکات اجرایی
۱. کف گود را قبل از بتن‌ریزی تراز و مرطوب کنید
۲. ضخامت یکنواخت حداقل ۵ سانتی‌متر رعایت شود
۳. در هوای گرم بعد از بتن‌ریزی آب‌پاشی کنید
۴. ۲۴ تا ۴۸ ساعت گیرش، سپس آرماتوربندی فونداسیون

برای سفارش سیمان بتن مگر با قیمت کارخانه و ارسال سریع، با کارشناسان ما تماس بگیرید.`,
    faqs: [
      ["آیا بتن مگر آرماتور می‌خواهد؟", "خیر — شبکه مسی (میلگرد نمره ۶) در بعضی پروژه‌ها گذاشته می‌شود ولی عیار و آرماتور طبق نقشه مهندس محاسب است."],
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  let title = "مقاله | مجله شهر ساختمانی";
  let description: string | undefined;
  let image: string | undefined;
  if (Number(id) > 0) {
    // serverApi هرگز throw نمی‌کند؛ در خطا متای پیش‌فرض می‌ماند
    // پاسخ تک‌ریسورس لاراول داخل data پیچیده می‌شود
    const p = (await serverApi<{ data: BlogPost }>(`/shop/posts/${id}`, 600))?.data;
    if (p?.title) {
      title = p.title;
      description =
        p.excerpt ??
        (p.content
          ? `${p.content.replace(/\s+/g, " ").trim().slice(0, 160)}…`
          : undefined);
      image = p.image_url ?? undefined;
    }
  } else {
    const dd = DEMO_BODY[id];
    title = FALLBACK_TITLES[id] ?? title;
    description = dd?.excerpt;
    image = FALLBACK_IMAGES[id];
  }
  return {
    title,
    description,
    alternates: { canonical: `/blog/${id}` },
    openGraph: {
      title,
      description,
      type: "article",
      images: image ? [{ url: image, alt: title }] : undefined,
    },
  };
}

/** عنوان/تصویر دمو برای متای مقالات placeholder */
const FALLBACK_TITLES: Record<string, string> = {
  "-1": "چرا بتن ترک می‌خورد؟ علل و راهکارها",
  "-2": "سیمان تیپ ۲ یا تیپ ۵؟ کدام برای پروژه شما؟",
  "-3": "اجرای بتن مگر — نکات اجرایی",
};
const FALLBACK_IMAGES: Record<string, string> = {
  "-1": "/images/articles/crack-concrete-1024x576.jpg",
  "-2": "/images/articles/Cement.jpg",
  "-3": "/images/articles/001.jpg",
};

// ISR — مقاله هر ۱۰ دقیقه تازه می‌شود؛ بدون generateStaticParams تا بیلد
// وابسته به دسترسی لحظه‌ای بک‌اند نباشد (رندر اولین درخواست کش می‌شود)
export const revalidate = 600;

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let post: (BlogPost & { body?: string }) | null = null;
  if (Number(id) > 0) {
    const res = await serverApiDetailed<{ data: BlogPost }>(`/shop/posts/${id}`, 600);
    if (res.kind === "error") {
      // خطای گذرای شبکه/۵xx — throw تا ISR نسخه‌ی سالم قبلی را نگه دارد؛
      // notFound اینجا ۴۰۴ دائمیِ کش‌شده می‌ساخت و مقاله دی‌ایندکس می‌شد.
      throw new Error(`[blog] backend unavailable for post ${id}`);
    }
    const r = res.kind === "ok" ? res.data?.data : undefined;
    if (r) {
      post = {
        ...r,
        image: r.image_url ?? null,
        excerpt:
          r.excerpt ??
          (r.content
            ? `${r.content.replace(/\s+/g, " ").trim().slice(0, 160)}…`
            : undefined),
        body: r.content ?? undefined,
      } as BlogPost & { body?: string };
    }
  }

  if (!post) {
    const dd = DEMO_BODY[id];
    if (dd) post = { id: Number(id), title: "", ...dd } as unknown as BlogPost & { body?: string };
  }
  if (!post) notFound();

  const meta = DEMO_BODY[id] ?? {};
  const author = meta.author ?? "تیم فنی شهر ساختمانی";
  const date =
    meta.date ?? (post as { created_at_jalali?: string | null }).created_at_jalali;
  const body = post.body ?? meta.body ?? post.excerpt ?? "";
  const faqs = meta.faqs ?? [];
  const paragraphs = body.split("\n").filter((p) => p.trim());
  const isHeading = (p: string) =>
    /^[۰-۹0-9]+\.|^[•]/.test(p.trim()) || p.length < 45;

  // مقالات مرتبط واقعی از بک‌اند؛ در خطا دمو
  const relatedRes = await serverApi<{ data: BlogPost[] }>("/shop/posts?per_page=4", 300);
  const relatedFromApi = (relatedRes?.data ?? [])
    .filter((r) => String(r.id) !== id)
    .slice(0, 3)
    .map((r) => ({
      id: String(r.id),
      title: r.title,
      image: r.image_url ?? "/images/articles/Cement.jpg",
    }));
  const DEMO_RELATED = [
    { id: "-2", title: "سیمان تیپ ۲ یا تیپ ۵؟ کدام برای پروژه شما؟", image: "/images/articles/Cement.jpg" },
    { id: "-3", title: "اجرای بتن مگر — نکات اجرایی", image: "/images/articles/001.jpg" },
    { id: "-1", title: "چرا بتن ترک می‌خورد؟ علل و راهکارها", image: "/images/articles/crack-concrete-1024x576.jpg" },
  ];
  const related = relatedFromApi.length
    ? relatedFromApi
    : DEMO_RELATED.filter((r) => r.id !== id);

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />

      {post && (
        <>
          <JsonLd
            data={articleJsonLd({
              title: post.title || FALLBACK_TITLES[id] || "مقاله",
              description: post.excerpt ?? null,
              image: post.image ?? FALLBACK_IMAGES[id] ?? "/images/articles/Cement.jpg",
              datePublished: post.created_at ?? null,
              slugOrId: id,
            })}
          />
          {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}
        </>
      )}

      <div className="md:mx-auto md:max-w-[1280px] px-4 py-6">
        {/* breadcrumb */}
        <nav className="mb-5 flex items-center gap-2 text-sm text-ink-secondary">
          <Link href="/" className="hover:text-brand">خانه</Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-brand">مجله شهر ساختمانی</Link>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          {/* ── main column ── */}
          <article>
            {/* H1 + meta row (bonmano meta-post) */}
            <h1 className="mb-4 text-2xl font-bold leading-10 text-ink md:text-[2rem] md:leading-[3rem]">
              {post.title}
            </h1>

            <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-border-subtle/60 py-3 text-xs text-ink-secondary">
              <span className="flex items-center gap-1.5">
                <span className="text-brand">📂</span>
                دسته: <Link href="/blog" className="font-bold text-brand hover:underline">آموزش‌های تخصصی</Link>
              </span>
              {author && (
                <span className="flex items-center gap-1.5">
                  <span className="text-brand">✍️</span>
                  ارسال توسط: <span className="font-bold text-ink">{author}</span>
                </span>
              )}
              {date && (
                <span className="num flex items-center gap-1.5">
                  <span className="text-brand">📅</span>
                  {date}
                </span>
              )}
            </div>

            {/* hero image */}
            {post.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.image}
                alt={post.title}
                className="mb-7 w-full rounded-3xl object-cover shadow-[0_4px_20px_rgba(48,48,66,0.1)]"
              />
            )}

            {/* body — rounded card like bonmano content */}
            <div className="rounded-3xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:p-10">
              {paragraphs.map((p, i) =>
                isHeading(p.trim()) ? (
                  <h2
                    key={i}
                    className="mb-3 mt-7 border-r-4 border-accent pr-3 text-lg font-bold text-ink first:mt-0"
                  >
                    {p}
                  </h2>
                ) : (
                  <p key={i} className="mb-5 text-[15px] leading-8 text-ink-secondary">
                    {p}
                  </p>
                ),
              )}

              {/* FAQ accordion (bonmano سوالات متداول) */}
              {faqs.length > 0 && (
                <div className="mt-8">
                  <h2 className="mb-4 text-lg font-bold text-ink">سوالات متداول</h2>
                  <div className="space-y-2.5">
                    {faqs.map(([q, a], i) => (
                      <details
                        key={i}
                        className="group overflow-hidden rounded-2xl border border-border-subtle/70 open:bg-surface-muted"
                      >
                        <summary className="flex cursor-pointer items-center justify-between px-5 py-3.5 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
                          {q}
                          <span className="text-brand transition-transform group-open:rotate-180">▾</span>
                        </summary>
                        <p className="border-t border-border-subtle/50 px-5 py-4 text-sm leading-7 text-ink-secondary">
                          {a}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* CTA */}
            <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-3xl bg-gradient-to-l from-header-from to-brand p-6 text-white md:flex-row">
              <p className="text-sm font-bold">نیاز به مشاوره خرید یا استعلام قیمت دارید؟</p>
              <div className="flex gap-2">
                <Link href="/products" className="rounded-xl bg-accent px-5 py-2.5 text-xs font-bold text-ink">
                  مشاهده محصولات
                </Link>
                <Link href="/inquiry" className="rounded-xl border border-white/50 px-5 py-2.5 text-xs font-bold">
                  استعلام قیمت
                </Link>
              </div>
            </div>
          </article>

          {/* ── sticky sidebar (bonmano article-aside) ── */}
          <aside className="hidden lg:block">
            <div className="sticky top-32 space-y-4">
              <div className="rounded-3xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
                <p className="mb-4 text-sm font-bold text-ink">آخرین مقالات منتشر شده</p>
                <ul className="space-y-3">
                  {related.map((r) => (
                    <li key={r.id}>
                      <Link href={`/blog/${r.id}`} className="group flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={r.image}
                          alt=""
                          className="size-14 shrink-0 rounded-xl object-cover"
                          loading="lazy"
                        />
                        <p className="line-clamp-3 text-xs leading-5 text-ink-secondary transition-colors group-hover:text-brand">
                          {r.title}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* sidebar banner → استعلام */}
              <Link
                href="/inquiry"
                className="block rounded-3xl bg-gradient-to-b from-brand to-header-from p-6 text-center text-white transition-transform hover:scale-[1.02]"
              >
                <span className="text-3xl">📋</span>
                <p className="mt-2 font-bold">استعلام قیمت رایگان</p>
                <p className="mt-1 text-[11px] leading-5 opacity-85">
                  کالای موردنظر در سایت نیست؟ ما از کارخانه استعلام می‌کنیم
                </p>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
