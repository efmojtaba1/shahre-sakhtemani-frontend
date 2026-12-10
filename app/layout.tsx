import type { Metadata } from "next";
import { vazirmatn, morabba, robotoNum } from "@/lib/fonts";
import { Providers } from "./Providers";
import { AppToastContainer } from "@/components/providers/AppToastContainer";
import { SvgSprite } from "@/components/atoms/icons/SvgSprite";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { FetchBackendRewrite } from "@/components/system/FetchBackendRewrite";
import { SITE_URL, SITE_NAME, organizationJsonLd, websiteJsonLd, JsonLd } from "@/lib/seo";
import "@fontsource/fira-code/400.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "شهر ساختمانی | بازار آنلاین مصالح ساختمانی", template: "%s | شهر ساختمانی" },
  description:
    "خرید آنلاین مصالح ساختمانی — سیمان، گچ، آجر، تایل و صدها محصول دیگر با قیمت عمده از تأمین‌کنندگان معتبر",
  applicationName: SITE_NAME,
  keywords: [
    "مصالح ساختمانی",
    "خرید سیمان",
    "قیمت سیمان",
    "خرید عمده مصالح",
    "گچ",
    "آجر",
    "سفال",
    "بازار مصالح ساختمانی",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "شهر ساختمانی | بازار آنلاین مصالح ساختمانی",
    description:
      "خرید آنلاین مصالح ساختمانی — سیمان، گچ، آجر، تایل و صدها محصول دیگر با قیمت عمده از تأمین‌کنندگان معتبر",
    images: [{ url: "/images/og-cover.jpg", width: 1200, height: 630, alt: "شهر ساختمانی" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "شهر ساختمانی | بازار آنلاین مصالح ساختمانی",
    description:
      "خرید آنلاین مصالح ساختمانی — سیمان، گچ، آجر، تایل و صدها محصول دیگر با قیمت عمده از تأمین‌کنندگان معتبر",
    images: ["/images/og-cover.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};

/**
 * Store pages render their own SiteHeader (gradient navy bar) full-width,
 * so the root layout keeps only main/footer — no extra padding or top header.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" data-scroll-behavior="smooth">
      {/* NOTE(next-16): با scroll-behavior: smooth در globals.css، از Next 16 به بعد
          خود Next دیگر در ناوبری scroll را override نمی‌کند؛ این attribute رفتار
          قبلی (پرش آنی به بالای صفحه در تعویض مسیر) را برمی‌گرداند. */}
      <body
        className={`${vazirmatn.variable} ${morabba.variable} ${robotoNum.variable} antialiased`}
      >
        <JsonLd data={organizationJsonLd} />
        <JsonLd data={websiteJsonLd} />
        <Providers>
          <FetchBackendRewrite />
          <SvgSprite />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <MobileBottomNav />
          <CartDrawer />
          <AppToastContainer />
        </Providers>
      </body>
    </html>
  );
}
