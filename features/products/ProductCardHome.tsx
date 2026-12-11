"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/design-tokens";
import { num } from "@/lib/api/products";
import type { Product } from "@/lib/api/products";
import { useCartStore } from "@/stores/cart";
import { api, isAuthed } from "@/lib/api/client";
import { useCompare } from "@/hooks/use-compare";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { QrImage } from "@/components/atoms/QrImage";

/** علاقه‌مندی محلی (localStorage) — بدون لاگین هم کار می‌کند؛ با سرور همگام می‌شود */
export const FAV_LOCAL_KEY = "shahre_sk_favorites";
export function localFavorites(): number[] {
  if (typeof window === "undefined") return [];
  try {
    return (JSON.parse(localStorage.getItem(FAV_LOCAL_KEY) ?? "[]") as unknown[]).map(Number).filter(Boolean);
  } catch {
    return [];
  }
}
export function setLocalFavorite(id: number, on: boolean): number[] {
  const cur = new Set(localFavorites());
  if (on) cur.add(id); else cur.delete(id);
  const next = [...cur];
  try {
    localStorage.setItem(FAV_LOCAL_KEY, JSON.stringify(next));
  } catch { /* quota */ }
  window.dispatchEvent(new Event("city-favorites-change"));
  return next;
}

/**
 * کارت محصول — ساختار/استایل مطابق ProductCard کافه‌شاپ:
 * shell با min-h، ست اکشن‌های عمودی بالا-چپ (علاقه‌مندی/مقایسه)، چیپ درصد تخفیف بالا-راست،
 * تصویر، نام ۲ خطی + تأمین‌کننده، ردیف قیمت (فعلی + خط‌خورده)، و پایین: امتیاز + دکمه
 * «افزودن به سبد» که پس از کلیک تا ۲ ثانیه «به سبد اضافه شد ✓» نشان می‌دهد (همان انیمیشن).
 *
 * افزوده‌های شهر ساختمانی: بج «عمده» و بج «اعتباری» روی کارت.
 */

const CARD_SHELL_CLASS =
  "group relative flex h-full min-h-[17.5rem] flex-col rounded-2xl bg-white p-2.5 shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-[0_6px_20px_rgba(48,48,66,0.1)] dark:bg-zinc-700 sm:min-h-[18.5rem] lg:min-h-[20rem] lg:p-4";

const SIDE_ACTION_BTN_CLASS =
  "flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/80 backdrop-blur-sm transition-colors duration-200 dark:bg-zinc-800/70 lg:h-8 lg:w-8";


const TITLE_BASE_CLASS =
  "block min-h-[2.5rem] text-[13px] font-bold text-ink-secondary line-clamp-2 dark:text-white sm:min-h-[2.75rem] sm:text-sm lg:min-h-[3.25rem] lg:text-base";

const SUPPLIER_CLASS = "mt-1 min-h-[1rem] truncate text-xs text-ink-muted";

export function ProductCardHome({
  product,
  className,
  isInFavoritesPage = false,
}: {
  product: Product;
  className?: string;
  isInFavoritesPage?: boolean;
}) {
  const add = useCartStore((s) => s.add);
  const { ids: compareIds, toggle: toggleCompare } = useCompare();
  const [favorited, setFavorited] = useState(false);
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const price = num(product.final_price) || num(product.price);
  const oldPrice = num(product.price);
  const hasDiscount = num(product.discount_percent) > 0;
  const wholesale = product.type === "wholesale";
  const credit = Boolean(product.is_credit_sale);
  const inCompare = compareIds.includes(product.id);

  // API لیست محصولات فیلد main_image را می‌فرستد؛ Demo/API قدیمی image.
  // آدرس مطلق uploads → مسیر نسبی پروکسی‌شده (next.config rewrite).
  const image = uploadedDisplayUrl(
    product.image ?? (product.main_image as string | null) ?? "",
  );
  const title = product.title ?? (product as { name?: string }).name ?? "";
  const barcode =
    (product.barcode as string | null | undefined)?.trim() || null;

  const pendingToggle = useRef(false);

  // وضعیت قلب: محلی (localStorage) بی‌درنگ؛ سرور (لاگین) در پس‌زمینه merge
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial value comes from localStorage (browser-only); reading it during render would break SSR hydration
    setFavorited(localFavorites().includes(product.id));
    const onChange = () => setFavorited(localFavorites().includes(product.id));
    window.addEventListener("city-favorites-change", onChange);
    return () => window.removeEventListener("city-favorites-change", onChange);
  }, [product.id]);

  useEffect(() => {
    if (!isAuthed() || !product.id) return;
    let dead = false;
    api
      .get("/user/favorites")
      .then((r) => {
        const ids = ((r.data?.data ?? []) as { id?: number }[])
          .map((f) => Number(f.id))
          .filter(Boolean);
        if (dead) return;
        // merge فقط وقتی که کاربر در این لحظه روی قلب این کارت نزده باشد (وگرنه race با toggle)
        if (!pendingToggle.current) {
          const merged = Array.from(new Set([...localFavorites(), ...ids]));
          try {
            localStorage.setItem(FAV_LOCAL_KEY, JSON.stringify(merged));
          } catch { /* ignore */ }
          window.dispatchEvent(new Event("city-favorites-change"));
        }
      })
      .catch(() => void 0);
    return () => {
      dead = true;
    };
  }, [product.id]);

  useEffect(() => () => { if (addedTimer.current) clearTimeout(addedTimer.current); }, []);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const qty = wholesale
      ? (Array.isArray(product.wholesale_steps) && Number(product.wholesale_steps[0])) || 1
      : 1;
    add(
      {
        productId: product.id,
        // تنوع پیش‌فرض از API (همان که قیمتش روی کارت است) — کلید واقعی سبد
        variationId:
          num(product.default_variation_id as number | string | undefined) || product.id,
        slug: product.slug ?? "",
        title: product.title ?? (product as { name?: string }).name ?? "",
        price,
        image: image ?? undefined,
      },
      qty,
    );
    setAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 2000);
  };

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !favorited;
    pendingToggle.current = true;
    setLocalFavorite(product.id, next); // UI فوری و حتی بدون لاگین
    window.dispatchEvent(new CustomEvent("city:favorites-changed")); // پنل علاقه‌مندی‌ها بی‌درنگ همگام شود (حتی مهمان)
    if (!isAuthed()) {
      pendingToggle.current = false;
      return;
    }
    try {
      if (next) await api.post("/user/favorites", { product_id: product.id });
      else await api.delete(`/user/favorites/${product.id}`);
      window.dispatchEvent(new CustomEvent("city:favorites-changed"));
    } catch {
      setLocalFavorite(product.id, !next); // خطای سرور → برگشت
    } finally {
      setTimeout(() => (pendingToggle.current = false), 300);
    }
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product.id);
  };

  return (
    <article className={cn(CARD_SHELL_CLASS, className)}>
      {/* اکشن‌های کناری — بالا-چپ مثل کافه‌شاپ */}
      <div className="absolute top-1.5 left-1.5 z-10 flex flex-col items-center gap-2">
        {!isInFavoritesPage && (
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={favorited ? "حذف از علاقه‌مندی" : "افزودن به علاقه‌مندی"}
            aria-pressed={favorited}
            className={cn(
              SIDE_ACTION_BTN_CLASS,
              favorited
                ? "text-danger"
                : "text-ink-faint hover:text-danger dark:text-zinc-300",
            )}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" className="lg:h-5 lg:w-5" fill={favorited ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7">
              <path d="M12 20.5s-7.5-4.7-9.3-9.4C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.6-1.8 4.7-9.3 9.4-9.3 9.4z" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={handleCompare}
          aria-label={inCompare ? "رفتن به مقایسه" : "افزودن به مقایسه"}
          className={cn(SIDE_ACTION_BTN_CLASS, inCompare ? "text-white bg-brand" : "text-ink-faint hover:text-brand dark:text-zinc-300")}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" className="lg:h-5 lg:w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 8 4 11l3 3M4 11h12M17 16l3-3-3-3M20 13H8" />
          </svg>
        </button>
      </div>

      {/* بج‌ها — بالا-راست */}
      <div className="absolute top-1.5 right-2 z-10 flex flex-col items-end gap-1">
        {barcode ? (
          <QrImage
            value={barcode}
            size={40}
            className="rounded-md border border-gray-100 bg-white p-0.5 shadow-sm"
          />
        ) : null}
        {hasDiscount && (
          <span className="badge-center num rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-header-from">
            {product.discount_percent}٪
          </span>
        )}
        {wholesale && (
          <span className="badge-center flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand ring-1 ring-brand/25" title="فقط به‌صورت عمده و با مقادیر تعیین‌شده قابل سفارش">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d="M12 3 3 8l9 5 9-5-9-5ZM3 16l9 5 9-5M3 12l9 5 9-5" />
            </svg>
            عمده
          </span>
        )}
        {credit && (
          <span className="badge-center flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success ring-1 ring-success/25" title="امکان خرید اعتباری (نسیه)">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="6" width="18" height="13" rx="2.5" />
              <path d="M3 10h18M16.5 15h1.5" />
            </svg>
            اعتباری
          </span>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="relative pt-9">
          <Link
            href={`/products/${product.slug}`}
            aria-label={title}
            className="relative mx-auto block h-28 w-28 sm:h-32 sm:w-32 lg:h-36 lg:w-36"
          >
            <Image
              src={image || "/images/cement/Saveh-portland-T2.webp"}
              alt={title}
              fill
              sizes="(min-width: 1024px) 144px, (min-width: 640px) 128px, 112px"
              className="object-contain transition-transform group-hover:scale-105"
            />
          </Link>
        </div>

        <h3 className={cn(TITLE_BASE_CLASS, "mt-2 text-center")}>
          <Link href={`/products/${product.slug}`}>{title}</Link>
        </h3>
        <p className={cn(SUPPLIER_CLASS, "text-center")}>
          {product.brand?.name ?? "\u00A0"}
        </p>

        <div className="mt-auto flex min-w-0 flex-nowrap items-center justify-center gap-x-1.5 overflow-hidden py-3 sm:gap-x-2" dir="rtl">
          <span className="num shrink-0 whitespace-nowrap text-sm font-bold text-success sm:text-base lg:text-base">
            {formatPrice(price)}
          </span>
          <span className="shrink-0 text-[10px] text-ink-muted sm:text-xs">تومان</span>
          {hasDiscount && oldPrice > price && (
            <span className="num min-w-0 truncate whitespace-nowrap text-xs text-ink-faint line-through sm:text-sm">
              {formatPrice(oldPrice)}
            </span>
          )}
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-2">
        <div className="order-1 flex shrink-0 gap-0.5" dir="rtl">
          {Array.from({ length: 5 }).map((_, i) => (
            <svg key={i} width="14" height="14" viewBox="0 0 24 24" className="lg:h-4 lg:w-4"
              fill={i < Math.round(num(product.rating) || 4) ? "#F5B301" : "none"}
              stroke="#F5B301" strokeWidth="1.6">
              <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
            </svg>
          ))}
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className={cn(
            "order-2 min-w-0 flex-1 rounded-full px-2.5 py-2 text-[11px] font-bold text-white transition-all sm:px-3",
            added ? "bg-success active:scale-95" : "bg-brand hover:bg-brand-dark active:scale-95",
          )}
        >
          <span className="inline-flex min-w-0 items-center justify-center gap-1 sm:gap-1.5">
            <svg width="16" height="16" viewBox="0 0 24 24" className="block shrink-0 sm:h-5 sm:w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h16l-1.3 12.3a1.8 1.8 0 01-1.8 1.7H7.1a1.8 1.8 0 01-1.8-1.7L4 7z" />
              <path d="M9 10V6a3 3 0 016 0v4" />
            </svg>
            <span className="whitespace-nowrap text-[10px] leading-none sm:text-[11px]">
              {added ? "به سبد اضافه شد ✓" : "افزودن به سبد"}
            </span>
          </span>
        </button>
      </div>
    </article>
  );
}
