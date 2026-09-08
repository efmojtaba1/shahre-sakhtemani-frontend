"use client";


import { useState } from "react";

/**
 * باشگاه مشتریان + رضایت مشتریان per UX doc (line 59) — home section:
 * ویدیو رضایت مشتریان محلی + مزایای عضویت (تخفیف تولد، باشگاه پیمانکاران).
 */
const BENEFITS = [
  { icon: "🎂", title: "تخفیف تولد", text: "ماه تولدت تخفیف ویژه — پروفایلت را کامل کن" },
  { icon: "⭐", title: "امتیاز خرید", text: "هر خرید = امتیاز؛ امتیاز = تخفیف خرید بعدی" },
  { icon: "👷", title: "باشگاه پیمانکاران", text: "پیمانکاران فعال: تسویه اعتباری + قیمت اختصاصی" },
  { icon: "🎬", title: "رضایت ویدئویی", text: "ویدیو رضایتت را بفرست — تخفیف نقدی بگیر" },
];

const TESTIMONIALS = [
  { name: "استاد رضا — بوشهر", role: "پیمانکار ساختمان", text: "شب جمعه سیمان لازم داشتم؛ فردا صبح بار توی کارگاه بود. توی این صنعت این یعنی همه‌چیز!" },
  { name: "مهندس کاشانی", role: "سرپرست کارگاه مسکن ملی", text: "دو ساله کل سیمان پروژه‌ها رو از همین‌جا می‌گیرم — قیمت شفاف، بدون چانه‌زنی." },
];

export function LoyaltySection() {
  const [videoIdx, setVideoIdx] = useState(0);

  return (
    <section className="md:mx-auto md:max-w-[1440px] px-4 pb-8">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-l from-header-from to-brand text-white">
        <div className="grid gap-6 p-6 md:grid-cols-2 md:p-10">
          {/* right: benefits */}
          <div>
            <h2 className="font-display text-2xl md:text-3xl">باشگاه مشتریان شهر ساختمانی</h2>
            <p className="mt-2 text-sm leading-7 opacity-90">
              چرا از ما خرید کنید؟ چون خرید بعدی‌تان ارزان‌تر می‌شود.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {BENEFITS.map((b) => (
                <div key={b.title} className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <span className="text-2xl">{b.icon}</span>
                  <p className="mt-1.5 text-sm font-bold">{b.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 opacity-85">{b.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* left: testimonials */}
          <div className="flex flex-col justify-center gap-3">
            <p className="text-sm font-bold opacity-90">🎬 رضایت مشتریان — با صدای خودشان</p>
            {TESTIMONIALS.map((t, i) => (
              <button
                key={t.name}
                onClick={() => setVideoIdx(i)}
                className={`rounded-2xl p-4 text-right transition-all ${
                  videoIdx === i ? "bg-white text-ink shadow-lg" : "bg-white/10 backdrop-blur hover:bg-white/20"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-accent text-lg text-ink">
                    ▶
                  </span>
                  <div className="flex-1">
                    <p className={`text-sm font-bold ${videoIdx === i ? "text-ink" : "text-white"}`}>{t.name}</p>
                    <p className={`text-[11px] ${videoIdx === i ? "text-ink-muted" : "opacity-75"}`}>{t.role}</p>
                  </div>
                </div>
                {videoIdx === i && (
                  <p className="mt-3 border-t border-border-subtle/40 pt-3 text-xs leading-6">{t.text}</p>
                )}
              </button>
            ))}
            <p className="mt-1 text-[10px] opacity-70">
              * ویدیوهای کامل در شبکه‌های اجتماعی ما — تماشا و نظربه ما هم اعلام کنید.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
