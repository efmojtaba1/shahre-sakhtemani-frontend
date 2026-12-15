import type { NextConfig } from "next";

/**
 * /backend/* → Laravel API (Render) — server-side proxy.
 * چرا: مرورگر فقط با دامنه Vercel حرف می‌زند (هم‌مبدا = بدون CORS؛ و
 * DNS آلوده onrender.com در ایران دور زده می‌شود چون Vercel سمت سرور fetch می‌کند).
 */
const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

const isDev = process.env.NODE_ENV !== "production";

/**
 * CSP بدون nonce تا صفحات استاتیک/ISR بمانند (nonce همهٔ صفحات را dynamic می‌کند).
 * script-src ناچار 'unsafe-inline' دارد چون Next اسکریپت‌های inline تزریق می‌کند؛
 * بقیهٔ دایرکتیوها تنگ بسته شده‌اند تا حتی در صورت تزریق، بارگذاری اسکریپت بیرونی و
 * ارسال داده به دامنهٔ ناشناس ممکن نباشد.
 * میزبان‌های مجاز: نشان (نقشه)، jsdelivr (leaflet-draw)، یوتیوب/آپارات (iframe مقالات)،
 * تصاویر API/سوپابیس/تایل نقشه/تامبنیل یوتیوب.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://static.neshan.org https://cdn.jsdelivr.net`,
  "style-src 'self' 'unsafe-inline' https://static.neshan.org https://cdn.jsdelivr.net",
  // کاشی‌های نقشه نشان از tileN.neshan.org می‌آیند (نه static.neshan.org)؛
  // با میزبان محدود نقشه خالی/خاکستری می‌شد و فقط خطای CSP در کنسول بود.
  `img-src 'self' data: blob: https://*.shahrsakhtemani.ir https://*.supabase.co https://*.neshan.org https://cdn.jsdelivr.net https://img.youtube.com https://*.tile.openstreetmap.org${isDev ? " http://localhost:* http://127.0.0.1:*" : ""}`,
  "font-src 'self' data:",
  `connect-src 'self' https://api.shahrsakhtemani.ir https://api.neshan.org https://static.neshan.org${isDev ? " ws: wss: http://localhost:* http://127.0.0.1:*" : ""}`,
  "frame-src https://www.youtube.com https://www.aparat.com",
  `media-src 'self' blob:${isDev ? " http://localhost:* http://127.0.0.1:*" : ""}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // هدر X-Powered-By: Next.js را حذف می‌کند (افشای کمتر)
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.shahrsakhtemani.ir" },
      { protocol: "https", hostname: "**.supabase.co" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
  experimental: {
    optimizePackageImports: ["@tanstack/react-query", "zustand"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
  // NOTE(next-16): گزینه eslint از کانفیگ حذف شده — next build دیگر lint نمی‌کند؛ lint با `npm run lint` جداگانه اجرا می‌شود.
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${BACKEND}/api/:path*`,
      },
      // فایل‌های آپلودشده: روی هاست، docroot به Laravel public/ اشاره
      // نمی‌کند و مسیر استاتیک uploads/* همیشه ۴۰۴ می‌شود. این پروکسی
      // فایل‌ها را از طریق route عمومی لاراول سرو می‌کند.
      {
        source: "/uploads/:path*",
        destination: `${BACKEND}/api/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
