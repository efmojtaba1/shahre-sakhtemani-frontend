import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ContactForm } from "@/components/molecules/contact/ContactForm";

export const metadata: Metadata = {
  title: "تماس با ما",
  description:
    "راه‌های ارتباط با شهر ساختمانی — تلفن، واتساپ، تلگرام، اینستاگرام، آدرس دفتر مرکزی و فرم پیام مستقیم",
  alternates: { canonical: "/contact" },
};

/**
 * تماس با ما — کانال‌های ارتباط + فرم پیام (پست به /user/tickets برای کاربر
 * لاگین‌شده؛ مهمان → لینک به تیکت) + نقشه/آدرس.
 */

const STORE_PHONE = "09198808798";
const STORE_PHONE_INTL = "989198808798";

const CHANNELS = [
  {
    icon: "📞",
    title: "تلفن فروشگاه",
    value: STORE_PHONE,
    href: `tel:${STORE_PHONE}`,
    hint: "شنبه تا پنجشنبه، ۸:۳۰ تا ۱۷:۳۰",
    accent: "bg-[#2F9A62]/10 text-[#2F9A62]",
  },
  {
    icon: "💬",
    title: "واتساپ",
    value: "پیام دهید",
    href: `https://wa.me/${STORE_PHONE_INTL}`,
    hint: "پاسخ‌دهی سریع در ساعات کاری",
    accent: "bg-[#25D366]/10 text-[#1da851]",
  },
  {
    icon: "✈️",
    title: "تلگرام",
    value: "پیام دهید",
    href: "https://t.me/",
    hint: "ارسال مدارک و پیگیری سفارش",
    accent: "bg-[#229ED9]/10 text-[#229ED9]",
  },
  {
    icon: "📸",
    title: "اینستاگرام",
    value: "دنبال کنید",
    href: "https://instagram.com/",
    hint: "اخبار قیمت و آموزش‌های کوتاه",
    accent: "bg-[#E1306C]/10 text-[#E1306C]",
  },
];

export default function ContactPage() {
  return (
    <main className="min-h-dvh bg-surface-muted">
      <SiteHeader />

      {/* hero */}
      <section className="bg-gradient-to-b from-header-from to-header-to px-5 pb-14 pt-10 text-center text-white">
        <p className="mb-2 text-sm font-medium text-white/70">تماس با ما</p>
        <h1 className="mx-auto max-w-2xl font-display text-3xl md:text-4xl">
          کنار شما هستیم — هر سوالی دارید بپرسید
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/80">
          کارشناسان شهر ساختمانی از طریق تلفن، واتساپ و چت آنلاین پاسخ‌گوی سوالات خرید،
          ارسال و پیگیری سفارش هستند.
        </p>
      </section>

      {/* کانال‌ها */}
      <section className="mx-auto -mt-8 max-w-[1100px] px-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHANNELS.map((c) => (
            <a
              key={c.title}
              href={c.href}
              target={c.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="rounded-2xl bg-white p-6 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-lg"
            >
              <span className={`mx-auto flex size-12 items-center justify-center rounded-full text-2xl ${c.accent}`}>
                {c.icon}
              </span>
              <p className="mt-3 font-bold text-ink">{c.title}</p>
              <p className="mt-1 text-sm text-brand" dir="auto">
                {c.value}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">{c.hint}</p>
            </a>
          ))}
        </div>
      </section>

      {/* فرم پیام + آدرس */}
      <section className="mx-auto max-w-[1100px] px-5 py-12">
        <div className="grid gap-6 md:grid-cols-5">
          {/* فرم */}
          <div className="rounded-2xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:col-span-3">
            <h2 className="mb-4 text-lg font-bold text-ink">پیام مستقیم به پشتیبانی</h2>
            <div className="space-y-3">
              <ContactForm />
              <p className="rounded-xl bg-surface-lavender p-3 text-xs leading-5 text-ink-secondary">
                برای پیگیری سریع‌تر می‌توانید تیکت پشتیبانی هم ثبت کنید؛ پاسخ در پنل کاربری قابل مشاهده است.
              </p>
              <Link
                href="/account/tickets"
                className="flex h-12 w-full items-center justify-center rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark"
              >
                ارسال تیکت پشتیبانی ←
              </Link>
              <Link
                href="/inquiry"
                className="flex h-12 w-full items-center justify-center rounded-xl bg-field text-sm font-bold text-brand transition-colors hover:bg-surface-lavender"
              >
                استعلام قیمت محصول
              </Link>
            </div>
          </div>

          {/* آدرس */}
          <div className="rounded-2xl bg-white p-6 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:col-span-2">
            <h2 className="mb-4 text-lg font-bold text-ink">دفتر مرکزی</h2>
            <p className="text-sm leading-7 text-ink-secondary">
              تهران، رباط‌کریم، بلوار امام خمینی، شهر صنعتی پرند، میدان ۱۴
            </p>
            <p className="mt-3 text-sm text-ink-secondary" dir="ltr">
              {STORE_PHONE}
            </p>
            <div className="mt-4 space-y-2">
              <a
                href="https://maps.google.com/?q=پرند+شهر+صنعتی+میدان+۱۴"
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl bg-field px-4 py-3 text-center text-xs font-bold text-brand transition-colors hover:bg-surface-lavender"
              >
                🗺️ مسیریابی با گوگل‌مپ
              </a>
              <a
                href="https://neshan.org/maps?q=پرند+شهر+صنعتی+میدان+۱۴"
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl bg-field px-4 py-3 text-center text-xs font-bold text-brand transition-colors hover:bg-surface-lavender"
              >
                🧭 مسیریابی با نشان
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
