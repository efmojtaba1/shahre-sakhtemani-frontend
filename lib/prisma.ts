import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function appendQueryParam(url: string, key: string, value: string): string {
  if (new RegExp(`${key}=`, "i").test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${key}=${value}`;
}

function withConnectTimeout(url: string): string {
  return appendQueryParam(url, "connect_timeout", "30");
}

function stripChannelBinding(url: string): string {
  return url
    .replace(/([?&])channel_binding=[^&]*(&)?/gi, (_match, sep, amp) =>
      amp ? sep : ""
    )
    .replace(/\?&/, "?")
    .replace(/[?&]$/, "");
}

/** تنظیم pool برای Neon / PgBouncer — dev و production */
function tunePooledUrl(url: string, connectionLimit: string): string {
  let tuned = stripChannelBinding(url);
  tuned = withConnectTimeout(tuned);
  const isLocal = /localhost|127\.0\.0\.1/i.test(url);
  // دیتابیس محلی (DBEngin) از TLS پشتیبانی نمی‌کند؛ فقط برای هاست‌های ریموت ssl را الزام کن.
  if (!isLocal) {
    tuned = appendQueryParam(tuned, "sslmode", "require");
  }
  if (!isLocal) {
    tuned = appendQueryParam(tuned, "pgbouncer", "true");
  }
  tuned = appendQueryParam(tuned, "pool_timeout", "30");
  tuned = appendQueryParam(tuned, "connection_limit", connectionLimit);
  return tuned;
}

/**
 * پروداکشن: pooler (DATABASE_URL)
 * توسعه: اتصال مستقیم (UNPOOLED) — بیدار کردن Neon و جلوگیری از خطای pooler
 * migrate/seed از DATABASE_URL_UNPOOLED در setup-neon-db استفاده می‌کنند
 */
export function resolveDatabaseUrl(): string | undefined {
  const pooled = process.env.DATABASE_URL?.trim();
  const unpooled = process.env.DATABASE_URL_UNPOOLED?.trim();

  if (!pooled && !unpooled) return undefined;

  if (process.env.NODE_ENV === "development" && unpooled) {
    return withConnectTimeout(stripChannelBinding(unpooled));
  }

  if (pooled) {
    const limit = process.env.NODE_ENV === "development" ? "3" : "5";
    return tunePooledUrl(pooled, limit);
  }

  return withConnectTimeout(stripChannelBinding(unpooled!));
}

const databaseUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(databaseUrl
      ? { datasources: { db: { url: databaseUrl } } }
      : {}),
  });

/** یک نمونه در همه محیط‌ها — جلوگیری از پر شدن pool در next start */
globalForPrisma.prisma = prisma;

/** آیا DATABASE_URL تنظیم شده است */
export function isDatabaseEnabled(): boolean {
  return Boolean(resolveDatabaseUrl());
}
