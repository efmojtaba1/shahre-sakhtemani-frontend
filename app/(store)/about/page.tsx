import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "درباره شهر ساختمانی | بازار آنلاین مصالح ساختمانی",
  description:
    "داستان شکل‌گیری شهر ساختمانی، ماموریت ما برای شفاف‌سازی بازار مصالح ساختمانی ایران و ارزش‌هایی که باور داریم",
  alternates: { canonical: "/about" },
};

/**
 * درباره ما — الگوی طرح فیگما: هدر گرادیان + بخش‌های روایی (داستان، ماموریت،
 * ارزش‌ها، اعداد) + CTA فروشگاه.
 */

const VALUES = [
  {
    icon: "🏭",
    title: "اتصال مستقیم به کارخانه",
    text: "بدون واسطه‌های میانی؛ قیمت همان چیزی است که کارخانه اعلام می‌کند — شفاف و قابل رهگیری.",
  },
  {
    icon: "📊",
    title: "قیمت روز، شفاف",
    text: "قیمت‌های به‌روز مصالح بر مبنای بازار و بورس کالا، بدون پنهان‌کاری و مذاکره پشت پرده.",
  },
  {
    icon: "🚚",
    title: "حمل و ارسال مطمئن",
    text: "از باربری‌های منتخب تا رهگیری لحظه‌ای مرسوله؛ مصالح شما سالم و سر وقت می‌رسد.",
  },
  {
    icon: "🤝",
    title: "پشتیبانی تخصصی",
    text: "کارشناسان ساختمان کنار شما هستند؛ از انتخاب عیار سیمان تا محاسبه متراژ سفال.",
  },
];

const STATS = [
  { value: "+۵۰۰", label: "محصول فعال" },
  { value: "+۱۲۰", label: "کارخانه و تأمین‌کننده" },
  { value: "+۳۱", label: "استان تحت پوشش ارسال" },
  { value: "+۱۰هزار", label: "سفارش موفق" },
];

export default function AboutPage() {
  return (
    <main className="min-h-dvh bg-surface-muted">
      <SiteHeader />

      {/* hero */}
      <section className="bg-gradient-to-b from-header-from to-header-to px-5 pb-14 pt-10 text-center text-white">
        <p className="mb-2 text-sm font-medium text-white/70">درباره ما</p>
        <h1 className="mx-auto max-w-2xl font-display text-3xl leading-relaxed md:text-4xl">
          ما بازار مصالح ساختمانی ایران را شفاف می‌کنیم
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/80">
          شهر ساختمانی پلی است بین کارخانه‌های تولید مصالح و سازندگان؛ تا خرید سیمان، آجر و
          گچ به‌سادگی و با قیمت شفاف انجام شود.
        </p>
      </section>

      {/* داستان */}
      <section className="mx-auto max-w-[1100px] px-5 py-12">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <h2 className="mb-4 text-2xl font-bold text-ink">داستان ما</h2>
            <p className="mb-3 text-sm leading-7 text-ink-secondary">
              هر کسی که ساختمان‌سازی کرده، قیمت‌های متفاوت برای یک کیسه سیمان را تجربه کرده
              است؛ جایی که اطلاعات پراکنده بود و اعتماد کمر. ما در سال ۱۴۰۳ با یک سوال ساده
              شروع کردیم: «چرا خرید مصالح باید این‌قدر سخت باشد؟»
            </p>
            <p className="text-sm leading-7 text-ink-secondary">
              امروز شهر ساختمانی با اتصال مستقیم به کارخانه‌های معتبر، خرید عمده مصالح را
              آنلاین، شفاف و قابل رهگیری کرده است — از استعلام قیمت تا تحویل در پای کار.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {STATS.map((st) => (
              <div
                key={st.label}
                className="rounded-2xl bg-white p-6 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)]"
              >
                <p className="font-display text-2xl text-brand">{st.value}</p>
                <p className="mt-1 text-xs text-ink-secondary">{st.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ماموریت */}
      <section className="mx-auto max-w-[1100px] px-5 pb-12">
        <div className="rounded-3xl bg-gradient-to-l from-header-from to-header-to p-8 text-white md:p-12">
          <h2 className="mb-3 text-xl font-bold">ماموریت ما</h2>
          <p className="max-w-2xl text-sm leading-7 text-white/85">
            ماموریت ما حذف ابهام از بازار مصالح است؛ قیمت مشخص، کیفیت تضمینی، ارسال قابل
            رهگیری و پشتیبانی واقعی — تا هر استادکار و پیمان‌کار با خیال راحت برنامه
            ساخت‌وساز خود را بچیند.
          </p>
        </div>
      </section>

      {/* ارزش‌ها */}
      <section className="mx-auto max-w-[1100px] px-5 pb-14">
        <h2 className="mb-6 text-center text-2xl font-bold text-ink">ارزش‌های ما</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <div
              key={v.title}
              className="rounded-2xl bg-white p-6 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-lg"
            >
              <span className="text-4xl">{v.icon}</span>
              <p className="mt-3 font-bold text-ink">{v.title}</p>
              <p className="mt-2 text-xs leading-6 text-ink-secondary">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1100px] px-5 pb-16 text-center">
        <Link
          href="/products"
          className="inline-flex h-13 items-center justify-center rounded-xl bg-brand px-10 py-4 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
        >
          مشاهده محصولات فروشگاه ←
        </Link>
      </section>
    </main>
  );
}
