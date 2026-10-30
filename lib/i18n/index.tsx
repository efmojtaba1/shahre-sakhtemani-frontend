"use client";

import { createContext, useContext, useEffect, useState } from "react";

/**
 * Lightweight i18n per UX doc (lines 16, 187):
 * - سه زبان fa / en / ar (صادرات — درآمد دلاری)
 * - Non-Iranian IP → defaults to English (doc line 187: «اگر IP غیر ایران سایت رو سرچ کرد
 *   سایت به زبان انگلیسی لود بشه») — via timezone+language heuristic, cookie-persisted.
 * - RTL for fa, LTR for en/ar (html dir swapped by the provider).
 */

export type Locale = "fa" | "en" | "ar";

export const LOCALES: { code: Locale; label: string; native: string; dir: "rtl" | "ltr" }[] = [
  { code: "fa", label: "Persian", native: "فارسی", dir: "rtl" },
  { code: "en", label: "English", native: "English", dir: "ltr" },
  { code: "ar", label: "Arabic", native: "العربية", dir: "rtl" },
];

const KEY = "shahre_sk_locale";

// ── dictionaries (site chrome + home) ────────────────────────────
const fa = {
  siteName: "شهر ساختمانی",
  backToShop: "بازگشت به فروشگاه",
  search: "جست و جوی محصولات عمده...",
  wholesale: "عمده",
  retail: "خورده",
  categories: "دسته بندی محصولات",
  specialSale: "فروش ویژه",
  bestSellers: "پرفروش ترین‌ها",
  certificates: "گواهینامه ها",
  articles: "مقالات",
  guides: "راهنمای خرید",
  projects: "نمونه‌کارها",
  credit: "خرید اعتباری",
  export: "صادرات",
  inquiry: "استعلام قیمت",
  compare: "مقایسه محصولات",
  cart: "سبد خرید",
  priceToday: "قیمت روز سیمان و گچ — بر اساس بورس کالا",
  calculator: "محاسبه‌گر مصالح پروژه",
  loyalty: "باشگاه مشتریان شهر ساختمانی",
  aiHelper: "دستیار هوشمند ساختمان",
  viewAll: "مشاهده همه",
  toman: "تومان",
  addToCart: "افزودن به سبد",
  login: "ورود | ثبت‌نام",
  quickLinks: "دسترسی سریع",
  contactUs: "در تماس باشیم",
  rights: "تمامی حقوق این سایت متعلق به شهر ساختمانی است.",
};

type Dict = typeof fa;

const en: Dict = {
  siteName: "Shahr Sakhtemani",
  backToShop: "← Back to store",
  search: "Search wholesale products...",
  wholesale: "Wholesale",
  retail: "Retail",
  categories: "Product Categories",
  specialSale: "Special Sale",
  bestSellers: "Best Sellers",
  certificates: "Certificates",
  articles: "Articles",
  guides: "Buying Guides",
  projects: "Our Projects",
  credit: "Credit Purchase",
  export: "Export",
  inquiry: "Price Inquiry",
  compare: "Compare Products",
  cart: "Cart",
  priceToday: "Today's cement & gypsum prices — based on IME market",
  calculator: "Material Calculator",
  loyalty: "Shahr Sakhtemani Loyalty Club",
  aiHelper: "AI Building Assistant",
  viewAll: "View all",
  toman: "Toman",
  addToCart: "Add to cart",
  login: "Login | Sign up",
  quickLinks: "Quick Links",
  contactUs: "Contact Us",
  rights: "All rights reserved by Shahr Sakhtemani.",
};

const ar: Dict = {
  siteName: "شهر البناء",
  backToShop: "← العودة إلى المتجر",
  search: "ابحث عن منتجات الجملة...",
  wholesale: "الجملة",
  retail: "التجزئة",
  categories: "فئات المنتجات",
  specialSale: "عرض خاص",
  bestSellers: "الأكثر مبيعاً",
  certificates: "الشهادات",
  articles: "المقالات",
  guides: "دليل الشراء",
  projects: "مشاريعنا",
  credit: "شراء بالائتمان",
  export: "التصدير",
  inquiry: "استفسار السعر",
  compare: "مقارنة المنتجات",
  cart: "عربة التسوق",
  priceToday: "أسعار اليوم للإسمنت والجبس — حسب بورس السلع",
  calculator: "حاسبة مواد البناء",
  loyalty: "نادي عملاء شهر البناء",
  aiHelper: "مساعد البناء الذكي",
  viewAll: "عرض الكل",
  toman: "تومان",
  addToCart: "أضف إلى السلة",
  login: "تسجيل الدخول | حساب جديد",
  quickLinks: "روابط سريعة",
  contactUs: "اتصل بنا",
  rights: "جميع الحقوق محفوظة لموقع شهر البناء.",
};

const DICTS: Record<Locale, Dict> = { fa, en, ar };

interface I18nCtx {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Dict;
  setLocale: (l: Locale) => void;
}

const Ctx = createContext<I18nCtx>({
  locale: "fa",
  dir: "rtl",
  t: fa,
  setLocale: () => {},
});

function detectInitial(): Locale {
  if (typeof window === "undefined") return "fa";
  const saved = localStorage.getItem(KEY) as Locale | null;
  if (saved && ["fa", "en", "ar"].includes(saved)) return saved;
  // doc: non-Iranian visitor → English. Heuristic: timezone + navigator.language
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  const lang = navigator.language ?? "fa";
  const iranTz = tz === "Asia/Tehran";
  if (iranTz) return "fa";
  if (lang.startsWith("ar")) return "ar";
  if (!lang.startsWith("fa")) return "en";
  return "fa";
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fa");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- detectInitial به localStorage/navigator/timezone نیاز دارد و فقط بعد از mount معتبر است؛ lazy-init باعث hydration mismatch در متن‌ها می‌شود
    setLocaleState(detectInitial());
  }, []);

  useEffect(() => {
    const meta = LOCALES.find((l) => l.code === locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = meta?.dir ?? "rtl";
    localStorage.setItem(KEY, locale);
  }, [locale]);

  const meta = LOCALES.find((l) => l.code === locale);

  return (
    <Ctx.Provider
      value={{
        locale,
        dir: meta?.dir ?? "rtl",
        t: DICTS[locale],
        setLocale: setLocaleState,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useI18n = () => useContext(Ctx);

/** Language switcher — header dropdown */
export function LangSwitcher({ compact }: { compact?: boolean }) {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="تغییر زبان"
        className="flex items-center gap-1.5 text-xs text-white/90 md:text-sm"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 4 5.6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.6-4-9s1.5-6.4 4-9z" />
        </svg>
        {!compact && <span>{LOCALES.find((l) => l.code === locale)?.native}</span>}
        {!compact && <span className="text-[8px]">▾</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-2 w-36 overflow-hidden rounded-xl bg-white py-1 shadow-xl">
            {LOCALES.map((l) => (
              <button
                key={l.code}
                onClick={() => {
                  setLocale(l.code);
                  setOpen(false);
                }}
                className={`block w-full px-4 py-2.5 text-right text-sm transition-colors hover:bg-surface-muted ${
                  locale === l.code ? "font-bold text-brand" : "text-ink-secondary"
                }`}
              >
                {l.native}
                {compact ? null : <span className="mr-2 text-[10px] text-ink-faint">{l.label}</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
