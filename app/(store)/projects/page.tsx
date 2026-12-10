import type { Metadata } from "next";
import Image from "next/image";
import { SiteHeader } from "@/components/layout/SiteHeader";
import Link from "next/link";

export const metadata: Metadata = {
  title: "نمونه‌کارهای شهر ساختمانی",
  description:
    "پروژه‌های تامین مصالح شهر ساختمانی — مسکن ملی، شهرداری اسلامشهر و همکاران؛ سابقه بارگیری، دپو و ساخت‌وساز با عکس",
  alternates: { canonical: "/projects" },
};

/**
 * نمونه‌کارها per UX doc (line 13): portfolio of partner projects —
 * مسکن ملی، شهرداری اسلامشهر، شرکت آفریقایی... with photos of
 * بارگیری، امضا، دپو، ساخت‌وساز — resume for both sides.
 */
const PROJECTS = [
  {
    id: 1,
    title: "مسکن ملی — فاز ۲ اسلامشهر",
    client: "شرکت عمران اسلامشهر",
    tags: ["تامین سیمان تیپ ۲", "۳۲۰ تن", "۱۴۰۳"],
    images: ["/images/articles/Cement.jpg", "/images/articles/001.jpg"],
  },
  {
    id: 2,
    title: "پروژه صادراتی عراق",
    client: "شریک تجاری بین‌المللی",
    tags: ["صادرات کنتینری", "گمرک بصره", "فاکتور دلاری"],
    images: ["/images/articles/crack-concrete-1024x576.jpg"],
  },
  {
    id: 3,
    title: "تعاونی مسکن شهرداری",
    client: "شهرداری منطقه ۱۲",
    tags: ["گچ ساختمانی", "تحویل دوره‌ای", "۱۸ ماه همکاری"],
    images: ["/images/articles/بتن-مگر-چیست؟-ostovarsazan.com_.jpg"],
  },
];

export default function ProjectsPage() {
  return (
    <div className="min-h-dvh bg-surface-muted">
      <SiteHeader />
      <div className="md:mx-auto md:max-w-[1280px] px-4 py-6">
        <div className="mb-2 text-right">
          <h1 className="text-2xl font-bold text-ink-secondary">نمونه‌کارها و همکاران ما</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-secondary">
            رزومه همکاری‌های شهر ساختمانی — از مسکن ملی تا صادرات بین‌المللی.
            تصاویر واقعی از بارگیری تا تحویل، اعتماد ما را نشان می‌دهد.
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PROJECTS.map((p) => (
            <article key={p.id} className="overflow-hidden rounded-3xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-lg">
              <div className="grid h-40 grid-cols-2">
                {p.images.slice(0, 2).map((img, i) => (
                  <div key={i} className={`relative h-full ${i === 0 ? "col-span-1" : ""}`}>
                    <Image src={img} alt={p.title} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
                  </div>
                ))}
              </div>
              <div className="p-5">
                <h2 className="mb-1 font-bold text-ink">{p.title}</h2>
                <p className="mb-3 text-xs text-ink-muted">{p.client}</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span key={t} className="badge-center rounded-full bg-field px-2.5 py-1 text-[10px] font-bold text-brand">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl bg-gradient-to-l from-header-from to-brand p-7 text-white md:flex-row">
          <div>
            <p className="text-lg font-bold">پروژه‌ای در دست اجرا دارید؟</p>
            <p className="mt-1 text-sm opacity-90">
              تامین مصالح پروژه شما با قرارداد رسمی و قیمت کارخانه — رزومه همکاری شما هم اینجا ثبت می‌شود.
            </p>
          </div>
          <Link href="/inquiry" className="shrink-0 rounded-2xl bg-accent px-8 py-3.5 text-sm font-bold text-ink hover:opacity-90">
            ثبت درخواست همکاری
          </Link>
        </div>
      </div>
    </div>
  );
}
