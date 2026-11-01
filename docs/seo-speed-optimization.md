# 📘 مستندات بهینه‌سازی سئو و سرعت — شهر ساختمانی

## 🔍 خلاصه پروژه
- **فرانت‌اند:** Next.js 16.4.3 (React 19)
- **بکند:** Laravel (PHP)
- **دامنه اصلی:** https://www.shahrsakhtemani.ir
- **هدف:** بالابردن سئو، سرعت و رابط کاربری

---

## ✅ بهینه‌سازی‌های انجام شده

### ⚙️ سرور / بکند (Laravel)
| مورد | جزئیات |
|------|--------|
| کش‌گذاری | بدون تغییر — `file`/`database` (پارس‌پک اشتراکی سرویس Redis ندارد؛ تغییر به redis سایت را می‌شکند) |
| OPcache | ✅ از قبل فعال (cPanel PHP Selector) |
| خطاهای لاگ (`products.status`، `findItemRow`) | ریشه: کد قدیمی روی هاست — کد لوکال هر دو را دارد؛ راه‌حل = دیپلوی ZIP جدید، بدون هیچ مایگریشن |

### 🌐 فرانت‌اند (Next.js)
| مورد | جزئیات |
|------|--------|
| `images` | فعال شده (remotePatterns + avif/webp + minimumCacheTTL) |
| `reactStrictMode` | فعال شده |
| `optimizePackageImports` | برای @tanstack/react-query, zustand |

### 📄 سئو (SEO)
| صفحه | وضعیت |
|------|--------|
| Home (`/`) | متادیتا، og:image, twitter:card، canonical ✅ |
| Products (`[slug]`) | Structured Data ✅ |
| Sitemap.xml | فعال و کش‌دار |
| Robots.txt | دینامیک و بهینه |

### 🖼️ بهینه‌سازی تصاویر
- همه `<img>`های استاتیک در HeroSlider با `<Image>` جایگزین شدند.
- فرمت‌های WebP و AVIF استفاده می‌شود.
- `priority` و `loading` بهینه‌سازی شده.

### 🔤 فونت‌ها
- `display: swap` تنظیم شده است.
- فونت‌های Vazirmatn, Morabba, Roboto استفاده می‌شود.

---

## 🛠️ تست نهایی

### ✅ وضعیت لینک‌ها
| لینک | وضعیت |
|------|--------|
| https://www.shahrsakhtemani.ir/ | ✅ 200 |
| https://www.shahrsakhtemani.ir/products | ✅ 200 |
| https://www.shahrsakhtemani.ir/credit | ✅ 200 |
| https://www.shahrsakhtemani.ir/export | ✅ 200 |
| https://www.shahrsakhtemani.ir/inquiry | ✅ 200 |
| https://www.shahrsakhtemani.ir/guides | ✅ 200 |
| https://www.shahrsakhtemani.ir/blog | ✅ 200 |
| https://www.shahrsakhtemani.ir/about | ✅ 200 |
| https://www.shahrsakhtemani.ir/contact | ✅ 200 |
| https://www.shahrsakhtemani.ir/cart | ✅ 200 |
| https://www.shahrsakhtemani.ir/robots.txt | ✅ 200 |
| https://www.shahrsakhtemani.ir/sitemap.xml | ✅ 200 |
| https://www.shahrsakhtemani.ir/products/saveh-t2 | ✅ 404 صحیح (اسلاگ دمو، محصول واقعی نیست — soft-404 نداریم) |
| https://www.shahrsakhtemani.ir/products/<اسلاگ واقعی> | ✅ 200 |

---

## 🐞 خطاهای لاگ هاست — تشخیص نهایی

هر سه خطا از **کد قدیمیِ دیپلوشده روی هاست** بود، نه کد لوکال:
- `column "status" does not exist` → لوکال با `is_active` کوئری می‌زند؛ جدول products ستون `status` ندارد و لازم هم نیست.
- `FlashSaleController::findItemRow()` → در لوکال موجود است.
- 500 گذرای صفحه محصول → لحظه قطعی بک‌اند؛ ISR نسخه سالم قبلی را نگه می‌دارد.

**راه‌حل: فقط دیپلوی ZIP جدید — بدون هیچ مایگریشن.**

---

## 🚀 دیپلوی بک‌اند (بدون SSH — cPanel)

1. ZIP آماده: `C:\Users\Mojtaba\Desktop\shahre-sakhtemani-backend-deploy.zip` (۵۹۹ فایل، ۶.۱۲MB — ریشه `shahrsakhtemani-backend`، بدون bootstrap/cache و .env و vendor و storage)
2. cPanel → File Manager → آپلود در `/home/h423918/` → Extract (merge روی پوشه موجود)
3. cPanel → Cron Jobs → یک‌باره: `/bin/bash /home/h423918/shahrsakhtemani-backend/deploy.sh` (migrate + پاک‌کردن کش‌ها) → بعد از اجرا، کرون را حذف کنید
4. بعد از آپلود، کش فرانت: `curl "https://www.shahrsakhtemani.ir/api/revalidate?secret=shahre-sk-dev-revalidate"`

---

## 📌 گام بعدی
- گسترش Structured Data به صفحات باقی‌مانده.
- بهینه‌سازی LCP/CLS با Lighthouse بعد از دیپلوی بک‌اند.