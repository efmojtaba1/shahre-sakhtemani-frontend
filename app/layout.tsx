import type { Metadata } from "next";
import { vazirmatn, morabba, robotoNum } from "@/lib/fonts";
import { Providers } from "./Providers";
import { AppToastContainer } from "@/components/providers/AppToastContainer";
import { SvgSprite } from "@/components/atoms/icons/SvgSprite";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "شهر ساختمانی | بازار آنلاین مصالح ساختمانی", template: "%s | شهر ساختمانی" },
  description:
    "خرید آنلاین مصالح ساختمانی — سیمان، گچ، آجر، تایل و صدها محصول دیگر با قیمت عمده از تأمین‌کنندگان معتبر",
};

/**
 * Store pages render their own SiteHeader (gradient navy bar) full-width,
 * so the root layout keeps only main/footer — no extra padding or top header.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body
        className={`${vazirmatn.variable} ${morabba.variable} ${robotoNum.variable} antialiased`}
      >
        <Providers>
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
