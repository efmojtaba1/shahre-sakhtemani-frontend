import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { type BlogPost } from "@/lib/api/products";
import { serverApi, serverApiDetailed } from "@/lib/api/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { notFound } from "next/navigation";
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd, JsonLd } from "@/lib/seo";
import sanitizeHtml from "sanitize-html";
import { BlogArticleContent } from "@/components/organisms/blog/BlogArticleContent";
import {
  articleContentExcerpt,
  articleContentWordCount,
  isArticleHtml,
} from "@/lib/article-content";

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

type ArticleBlock =
  | { type: "h2"; id: string; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "p"; text: string };

type ArticleH2 = Extract<ArticleBlock, { type: "h2" }>;

/** بدنه‌ی متنی ادمین را به بلوک‌های h2/h3/لیست/پاراگراف تبدیل می‌کند */
function parseArticleBlocks(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  const para: string[] = [];
  const list: string[] = [];
  let h2Count = 0;
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.splice(0).join("\n") });
    if (list.length) blocks.push({ type: "ul", items: list.splice(0) });
  };
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("## ")) {
      flush();
      h2Count += 1;
      blocks.push({ type: "h2", id: `section-${h2Count}`, text: line.slice(3).trim() });
    } else if (line.startsWith("### ")) {
      flush();
      blocks.push({ type: "h3", text: line.slice(4).trim() });
    } else if (line.startsWith("- ")) {
      if (para.length) flush();
      list.push(line.slice(2).trim());
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return blocks;
}

/**
 * HTML ادیتور TipTap → HTML امن برای رندر.
 * فقط تگ‌های مجاز سایت بلاگ می‌مانند و H2ها id می‌گیرند تا فهرست مطالب کار کند.
 */
function prepareArticleHtml(html: string): { html: string; h2s: ArticleH2[] } {
  const clean = sanitizeHtml(html, {
    // همان مجموعه‌ای که ادیتور TipTap تولید می‌کند (به‌جز تگ‌های خطرناک)
    allowedTags: [
      "p", "h2", "h3", "h4", "strong", "em", "b", "i", "u", "s", "mark", "del",
      "ul", "ol", "li", "blockquote", "a", "br", "hr", "code", "pre",
      "sub", "sup",
      "table", "thead", "tbody", "tr", "th", "td", "colgroup", "col",
      "img", "label", "span", "input", "div", "details", "summary", "iframe",
    ],
    allowedAttributes: {
      // جهت متن (RTL/LTR) روی هر تگ بی‌خطر است
      "*": ["dir"],
      a: ["href", "title"],
      img: ["src", "alt", "title", "width", "style"],
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
      h4: ["style"],
      tr: ["style", "class"],
      th: ["colspan", "rowspan", "style"],
      td: ["colspan", "rowspan", "style"],
      table: ["style", "data-radius", "data-borders"],
      colgroup: ["span"],
      col: ["span", "width", "style"],
      span: ["style", "data-type", "data-name"],
      div: ["data-type", "data-video-embed", "data-youtube-video", "class", "style"],
      details: ["open"],
      summary: [],
      iframe: [
        "src", "width", "height", "frameborder", "allow", "allowfullscreen",
        "loading", "title", "class",
      ],
      ul: ["data-type", "style"],
      ol: ["style", "start", "type"],
      li: ["data-type", "data-checked"],
      // چک‌باکس چک‌لیست‌ها فقط نمایشی (غیرفعال) است
      input: ["type", "checked", "disabled"],
    },
    // فقط ویدیوهای یوتیوب/آپارات اجازهٔ جاسازی دارند
    allowedIframeHostnames: [
      "www.youtube.com", "youtube.com", "www.youtube-nocookie.com",
      "www.aparat.com", "aparat.com",
    ],
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify)$/],
        "line-height": [/^\d{1,2}(\.\d{1,2})?$/],
        "margin-top": [/^\d{1,3}(\.\d{1,2})?(px|rem|em)$/],
        "margin-bottom": [/^\d{1,3}(\.\d{1,2})?(px|rem|em)$/],
        "font-size": [/^\d{1,3}px$/],
      },
      // ترازبندی عکس: بلوکِ تمام‌عرض با حاشیهٔ خودکار سمت مقابل
      img: {
        width: [/^\d{1,3}%$/],
        display: [/^block$/],
        "margin-left": [/^(auto|0(px)?)$/],
        "margin-right": [/^(auto|0(px)?)$/],
      },
      ul: { "list-style-type": [/^[a-z-]+$/] },
      ol: { "list-style-type": [/^[a-z-]+$/] },
      col: { width: [/^\d{1,4}px$/] },
      span: {
        color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "font-size": [/^\d{1,3}px$/],
      },
      table: {
        "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "margin-left": [/^(auto|0)$/],
        "margin-right": [/^(auto|0)$/],
      },
      div: {
        width: [/^\d{1,3}%$/],
        "margin-left": [/^(auto|0(px)?)$/],
        "margin-right": [/^(auto|0(px)?)$/],
      },
      td: {
        "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "border-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "text-align": [/^(left|right|center)$/],
        "vertical-align": [/^(top|middle|bottom)$/],
      },
      th: {
        "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "border-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/],
        "text-align": [/^(left|right|center)$/],
        "vertical-align": [/^(top|middle|bottom)$/],
      },
    },
    // لینک‌های خارجی امن باز شوند؛ عرض تصویر از attribute به style امن تبدیل شود
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, rel: "noopener noreferrer" },
      }),
      img: (tagName, attribs) => {
        // عرض از attribute به style می‌رود ولی style ترازبندی (حاشیهٔ خودکار) حفظ شود
        const { width, style, ...rest } = attribs;
        const styles = [width ? `width: ${width}` : "", style ?? ""].filter(Boolean).join("; ");
        return {
          tagName,
          attribs: styles ? { ...rest, style: styles } : rest,
        };
      },
    },
  });
  const h2s: ArticleH2[] = [];
  const withIds = clean.replace(/<h2>([\s\S]*?)<\/h2>/gi, (_m, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").trim();
    if (!text) return `<h2>${inner}</h2>`;
    h2s.push({ type: "h2", id: `section-${h2s.length + 1}`, text });
    return `<h2 id="section-${h2s.length}">${inner}</h2>`;
  });
  return { html: withIds, h2s };
}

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
        p.excerpt ?? (p.content ? articleContentExcerpt(p.content) || undefined : undefined);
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
          (r.content ? articleContentExcerpt(r.content) || undefined : undefined),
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
  // مقالات جدید با ادیتور TipTap به صورت HTML ذخیره می‌شوند؛ مقالات قدیمی
  // مارک‌داون سبک خودمان‌اند و همان پارسر قبلی را نگه داشته‌اند.
  const htmlArticle = isArticleHtml(body);
  const preparedHtml = htmlArticle ? prepareArticleHtml(body) : null;
  const structured = !htmlArticle && /^[ \t]*#{2,3} /m.test(body);
  const blocks = structured ? parseArticleBlocks(body) : [];
  const legacyParagraphs =
    structured || htmlArticle ? [] : body.split("\n").filter((p) => p.trim());
  const isHeading = (p: string) =>
    /^[۰-۹0-9]+\.|^[•]/.test(p.trim()) || p.length < 45;
  const h2s = preparedHtml
    ? preparedHtml.h2s
    : blocks.filter((b): b is ArticleH2 => b.type === "h2");
  const wordCount = articleContentWordCount(body);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const gallery = post.gallery ?? [];
  const products = post.products ?? [];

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
  // دمو فقط برای مقالات placeholder (id منفی)؛ مقاله واقعی بدون داده، بخش مرتبط ندارد
  const related = relatedFromApi.length
    ? relatedFromApi
    : Number(id) > 0
      ? []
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
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "خانه", href: "/" },
              { name: "مجله", href: "/blog" },
              { name: post.title || "مقاله", href: `/blog/${id}` },
            ])}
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
              <span className="num">زمان مطالعه: {readingMinutes.toLocaleString("fa-IR")} دقیقه</span>
            </div>

            {/* hero image */}
            {post.image && (
              <div className="relative mb-7 aspect-video w-full overflow-hidden rounded-3xl shadow-[0_4px_20px_rgba(48,48,66,0.1)]">
                <Image src={post.image} alt={post.title} fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
              </div>
            )}

            {h2s.length >= 2 && (
              <nav
                aria-label="فهرست مطالب"
                className="mb-5 rounded-3xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]"
              >
                <p className="mb-3 text-sm font-bold text-ink">فهرست مطالب</p>
                <ol className="list-decimal space-y-2 pr-5 text-sm text-ink-secondary">
                  {h2s.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="transition-colors hover:text-brand">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* body — rounded card like bonmano content */}
            <div className="rounded-3xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:p-10">
              {htmlArticle && preparedHtml ? (
                <BlogArticleContent html={preparedHtml.html} />
              ) : structured
                ? blocks.map((b, i) => {
                    if (b.type === "h2")
                      return (
                        <h2
                          key={i}
                          id={b.id}
                          className="mb-3 mt-7 scroll-mt-32 border-r-4 border-accent pr-3 text-lg font-bold text-ink first:mt-0"
                        >
                          {b.text}
                        </h2>
                      );
                    if (b.type === "h3")
                      return (
                        <h3 key={i} className="mb-2 mt-5 text-base font-bold text-ink">
                          {b.text}
                        </h3>
                      );
                    if (b.type === "ul")
                      return (
                        <ul
                          key={i}
                          className="mb-5 list-disc space-y-2 pr-6 text-[15px] leading-8 text-ink-secondary"
                        >
                          {b.items.map((item, j) => (
                            <li key={j}>{item}</li>
                          ))}
                        </ul>
                      );
                    return (
                      <p key={i} className="mb-5 whitespace-pre-line text-[15px] leading-8 text-ink-secondary">
                        {b.text}
                      </p>
                    );
                  })
                : legacyParagraphs.map((p, i) =>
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

            {gallery.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-3 rounded-3xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:grid-cols-3 md:p-5">
                {gallery.map((g) => (
                  <div key={g.id} className="relative h-32 w-full overflow-hidden rounded-2xl md:h-44">
                    <Image
                      src={g.url}
                      alt={g.alt || post.title}
                      fill
                      sizes="(min-width: 768px) 33vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            {products.length > 0 && (
              <section className="mt-6 rounded-3xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:p-8">
                <h2 className="mb-4 text-lg font-bold text-ink">محصولات مرتبط</h2>
                <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {products.map((p) => {
                    const cardClass = "flex items-center gap-3 rounded-2xl border border-border-subtle/70 p-3";
                    const content = (
                      <>
                        {p.image_url && (
                          <Image
                            src={p.image_url}
                            alt=""
                            width={56}
                            height={56}
                            className="size-14 shrink-0 rounded-xl object-cover"
                          />
                        )}
                        <span className="line-clamp-2 text-sm font-bold leading-6 text-ink">{p.name}</span>
                      </>
                    );
                    return (
                      <li key={p.id}>
                        {p.slug ? (
                          <Link
                            href={`/products/${p.slug}`}
                            className={`${cardClass} transition-colors hover:border-brand`}
                          >
                            {content}
                          </Link>
                        ) : (
                          <div className={cardClass}>{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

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
              {related.length > 0 && (
              <div className="rounded-3xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
                <p className="mb-4 text-sm font-bold text-ink">آخرین مقالات منتشر شده</p>
                <ul className="space-y-3">
                  {related.map((r) => (
                    <li key={r.id}>
                      <Link href={`/blog/${r.id}`} className="group flex items-center gap-3">
                        <Image
                          src={r.image}
                          alt=""
                          width={56}
                          height={56}
                          className="size-14 shrink-0 rounded-xl object-cover"
                        />
                        <p className="line-clamp-3 text-xs leading-5 text-ink-secondary transition-colors group-hover:text-brand">
                          {r.title}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              )}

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
