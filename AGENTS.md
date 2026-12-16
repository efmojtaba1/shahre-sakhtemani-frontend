<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## npm و وابستگی ها

- npm این ماشین (v12) دانلود پکیج از آدرس remote را بلاک می کند (`EALLOWREMOTE`). برای نصب tarball/URL: `npm install <url> --allow-remote=all` — فلگ بدون مقدار کافی نیست. `.npmrc` را برای این کار باز نکن.
- `xlsx` در `package.json` از CDN رسمی SheetJS (`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`) نصب می شود؛ `npm ci`/`npm install` روی ماشین تازه برای این پکیج به همان فلگ نیاز دارد.
- `overrides` در `package.json` (`deepmerge-ts`, `effect`) برای بستن advisories وابستگی های CLI توسعه Prisma است؛ قبل از حذفشان `npm audit` بگیر.

## dev server و پورت ها

- پورت 3000 این ماشین ممکن است توسط WhatsApp bridge هرمس اشغال باشد؛ dev server را با `npm run dev -- -p 3001` بالا بیاور.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## ستون عملیات جداول ادمین

- ستون عملیات در همه فرم ها ۲۰px از لبه جدول فاصله دارد (در RTL سمت چپ). این قانون سراسری در `app/globals.css` اعمال شده؛ با override محلی (`[&_td:last-child]:!pe-*`) نقض نشود و ردیف دکمه ها از عرض محتوا بیرون نزند.
- دکمه فعال/غیرفعال با کلیک عرضش تغییر نکند: هر دو برچسب با `AdminToggleLabel` رزرو می شوند.
- برای رسیدن به ۲۰px، عرض ستون عملیات تنظیم شود (مثل `lg:w-[1%]` + `whitespace-nowrap`)، نه کشیدن یا جمع کردن دکمه ها.
- در نمای تامین‌کنندهٔ جزئیات سفارش، جمع اقلام همان تامین‌کننده نمایش داده شود؛ نه جمع کل سفارش.
