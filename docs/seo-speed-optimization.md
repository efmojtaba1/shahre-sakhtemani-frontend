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
| کش‌گذاری | `CACHE_DRIVER=redis` |
| سشن | `SESSION_DRIVER=redis` |
| صف | `QUEUE_CONNECTION=redis` |
| OPcache | بررسی و فعال‌سازی در سرور |

### 🌐 فرانت‌اند (Next.js)
| مورد | جزئیات |
|------|--------|
| `images` | فعال شده (remotePatterns + avif/webp) |
| `swcMinify` | فعال شده |
| `reactStrictMode` | فعال شده |
| `optimizePackageImports` | برای @tanstack/react-query, zustand |
| `bundle analyzer` | افزوده شده (ANALYZE=true) |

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
| https://www.shahrsakhtemani.ir/products/saveh-t2 | ❌ 500 (خطای بکند) |

---

## 🐞 خطاهای شناسایی شده

### 1. خطای دیتابیس محصولات
- پیام: `column "status" does not exist`
- راه‌حل:
 ```bash
 php artisan migrate:status | grep products
 php artisan migrate
 ```

---

## 📌 گام بعدی
- رفع خطای بکند برای صفحات محصول.
- گسترش Structured Data به بقیه صفحات.
- بهینه‌سازی LCP و CLS با Lighthouse.