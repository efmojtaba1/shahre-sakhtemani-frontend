
/**
 * Shared SEO metadata — JSON-LD injected per page type.
 * Organization on home, Product on single product (doc: سئو در اولویت).
 */

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://shahresakhtemani.ir";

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

/** Product schema for single product page */
export function productJsonLd(p: {
  title: string;
  final_price: number;
  image?: string | null;
  brand?: { name: string } | null;
  in_stock?: boolean;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    image: p.image ? [p.image] : undefined,
    brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "IRT",
      price: p.final_price,
      availability: p.in_stock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: SITE_URL,
    },
  };
}

/** helper component for injecting ld+json */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
