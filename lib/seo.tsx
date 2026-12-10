
/**
 * Shared SEO metadata — JSON-LD injected per page type.
 * Organization on home, Product on single product (doc: سئو در اولویت).
 *
 * دامنهٔ کانونیال عمداً ثابت و www است: دامنهٔ بدون www رکورد DNS سالم ندارد
 * (SERVFAIL) و متغیر NEXT_PUBLIC_SITE_URL روی Vercel همین مقدار اشتباه (بدون
 * www) را دارد — برای همین به env تکیه نمی‌کنیم. اگر روزی دامنهٔ کانونیال
 * عوض شد فقط همین ثابت را تغییر بده.
 */
export const SITE_URL = "https://www.shahrsakhtemani.ir";

export const SITE_NAME = "شهر ساختمانی";

/** path نسبی → آدرس مطلق روی دامنهٔ کانونیال (ورودی مطلق دست‌نخورده) */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "شهر ساختمانی",
  alternateName: "Shahr Sakhtemani",
  url: SITE_URL,
  logo: `${SITE_URL}/images/logo.webp`,
  description:
    "بازار آنلاین مصالح ساختمانی — خرید عمده سیمان، گچ، سفال و آجر با قیمت کارخانه",
  telephone: "+98-9198808798",
  address: {
    "@type": "PostalAddress",
    addressLocality: "تهران",
    addressCountry: "IR",
    streetAddress: "دفتر فروش: تهران - نبش مهستان پلاک ۲۴۴",
  },
  sameAs: [
    "https://t.me/shahresakhtemani",
    "https://instagram.com/shahresakhtemani",
  ],
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "شهر ساختمانی",
  url: SITE_URL,
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/products?search={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

/** Product schema for single product page — آدرس تصویر و آفر باید مطلق باشد */
export function productJsonLd(p: {
  title: string;
  description?: string | null;
  final_price: number;
  image?: string | null;
  brand?: { name: string } | null;
  in_stock?: boolean;
  slug?: string;
  sku?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description || undefined,
    image: p.image ? [absoluteUrl(p.image)] : undefined,
    sku: p.sku || undefined,
    brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
    offers: {
      "@type": "Offer",
      url: absoluteUrl(p.slug ? `/products/${p.slug}` : "/products"),
      priceCurrency: "IRR",
      // قیمت‌ها در پروژه به تومان ذخیره می‌شوند؛ schema.org واحد رسمی ایران (ریال) را می‌خواهد.
      price: p.final_price * 10,
      availability: p.in_stock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
}

/** BreadcrumbList — items به ترتیب از ریشه؛ آخرین آیتم صفحهٔ جاری */
export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.href),
    })),
  };
}

/** Article schema برای صفحات مجله */
export function articleJsonLd(p: {
  title: string;
  description?: string | null;
  image?: string | null;
  datePublished?: string | null;
  slugOrId: string | number;
  author?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: p.title,
    description: p.description || undefined,
    image: p.image ? [absoluteUrl(p.image)] : undefined,
    datePublished: p.datePublished || undefined,
    dateModified: p.datePublished || undefined,
    author: { "@type": "Organization", name: p.author || SITE_NAME },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/images/logo.webp` },
    },
    mainEntityOfPage: absoluteUrl(`/blog/${p.slugOrId}`),
  };
}

/** FAQPage برای مقالاتی که پرسش‌وپاسخ دارند */
export function faqJsonLd(faqs: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

/** helper component for injecting ld+json */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
