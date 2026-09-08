# فونت‌های موردنیاز

این فایل‌ها را دانلود و در همین پوشه قرار دهید (طبق فیگما):

| فایل | منبع |
|---|---|
| `Vazirmatn-Regular.woff2` | github.com/rastikerdar/vazirmatn (v33.003) |
| `Vazirmatn-Medium.woff2` | همان |
| `Vazirmatn-SemiBold.woff2` | همان |
| `Vazirmatn-Bold.woff2` | همان |
| `Morabba-Bold.woff2` | github.com/rastikerdar/morabba-font |
| `Roboto-Medium.woff2` | fonts.google.com/specimen/Roboto |

دانلود سریع:
```bash
# Vazirmatn
curl -L -o public/fonts/Vazirmatn-Regular.woff2 https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2
curl -L -o public/fonts/Vazirmatn-Medium.woff2  https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Medium.woff2
curl -L -o public/fonts/Vazirmatn-SemiBold.woff2 https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-SemiBold.woff2
curl -L -o public/fonts/Vazirmatn-Bold.woff2    https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2
# Morabba
curl -L -o public/fonts/Morabba-Bold.woff2 https://cdn.jsdelivr.net/gh/rastikerdar/morabba-font@v1.001/fonts/webfonts/Morabba-Bold.woff2
```

تا زمان قرارگیری فایل‌ها، `next dev` روی صفحات فونت خطا می‌دهد —
یا این فایل‌ها را بگذارید، یا موقتاً `lib/fonts.ts` را از layout حذف کنید.
