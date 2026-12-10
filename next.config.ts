import type { NextConfig } from "next";

/**
 * /backend/* → Laravel API (Render) — server-side proxy.
 * چرا: مرورگر فقط با دامنه Vercel حرف می‌زند (هم‌مبدا = بدون CORS؛ و
 * DNS آلوده onrender.com در ایران دور زده می‌شود چون Vercel سمت سرور fetch می‌کند).
 */
const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

const nextConfig: NextConfig = {
  reactStrictMode: true,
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
