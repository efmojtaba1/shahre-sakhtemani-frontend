import type { NextConfig } from "next";

/**
 * /backend/* → Laravel API (Render) — server-side proxy.
 * چرا: مرورگر فقط با دامنه Vercel حرف می‌زند (هم‌مبدا = بدون CORS؛ و
 * DNS آلوده onrender.com در ایران دور زده می‌شود چون Vercel سمت سرور fetch می‌کند).
 */
const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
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
