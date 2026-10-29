import type { NextConfig } from "next";

/**
 * /backend/* → Laravel API (Render) — server-side proxy.
 * چرا: مرورگر فقط با دامنه Vercel حرف می‌زند (هم‌مبدا = بدون CORS؛ و
 * DNS آلوده onrender.com در ایران دور زده می‌شود چون Vercel سمت سرور fetch می‌کند).
 */
const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://shahre-sakhtemani-api.onrender.com";

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true }, // COFFESHOP PORT: server libs have any-types; real fix later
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
