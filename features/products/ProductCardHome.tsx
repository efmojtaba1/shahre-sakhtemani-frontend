import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/design-tokens";
import { num } from "@/lib/api/products";
import type { Product } from "@/lib/api/products";

/**
 * Product card per Home.png: white rounded-2xl, heart top-right, green ۱۲٪ chip,
 * cement bag image, title, green old-price strikethrough + ۱۲۵,۰۰۰ تومان,
 * 5 yellow-outline stars + basket icon bottom-left.
 */
export function ProductCardHome({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-[0_6px_20px_rgba(48,48,66,0.1)]",
        className,
      )}
    >
      <div className="mb-2 flex items-start justify-between">
        <button aria-label="علاقه‌مندی" className="p-1 text-ink-faint hover:text-danger">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M12 20.5s-7.5-4.7-9.3-9.4C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.6-1.8 4.7-9.3 9.4-9.3 9.4z" />
          </svg>
        </button>
        {num(product.discount_percent) > 0 && (
          <span className="num rounded-full bg-success px-2.5 py-1 text-xs font-bold text-white">
            {product.discount_percent}٪
          </span>
        )}
      </div>

      <Link href={`/products/${product.slug}`} className="mx-auto block aspect-square w-[70%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image ?? "/images/cement/Saveh-portland-T2.webp"}
          alt={product.title}
          className="h-full w-full object-contain transition-transform group-hover:scale-105"
          loading="lazy"
        />
      </Link>

      <h3 className="mb-2 line-clamp-1 text-center text-[15px] font-bold text-ink-secondary">
        <Link href={`/products/${product.slug}`}>{product.title}</Link>
      </h3>

      <Link
        href={`/products/${product.slug}#product-guide`}
        className="mx-auto mb-2 flex w-fit items-center gap-1 text-xs text-brand hover:underline"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.3a2.5 2.5 0 114.1 1.9c-.8.7-1.6 1.2-1.6 2.3M12 17h.01" />
        </svg>
        راهنمای خرید
      </Link>

      <div className="mb-2 flex items-center justify-center gap-2 text-sm" dir="rtl">
        {num(product.price) > num(product.final_price) && (
          <span className="num text-success line-through">{formatPrice(num(product.price))}</span>
        )}
        <span className="text-ink-muted">تومان</span>
        <span className="num font-bold text-ink-secondary">{formatPrice(num(product.final_price) || num(product.price))}</span>
      </div>

      <div className="mt-auto flex items-center justify-between">
        <div className="flex gap-0.5" dir="rtl">
          {Array.from({ length: 5 }).map((_, i) => (
            <svg key={i} width="16" height="16" viewBox="0 0 24 24"
              fill={i < Math.round(num(product.rating) || 4) ? "#F5B301" : "none"}
              stroke="#F5B301" strokeWidth="1.6">
              <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
            </svg>
          ))}
        </div>
        <button
          aria-label="افزودن به سبد"
          className="text-ink-secondary transition-colors hover:text-brand"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M4 7h16l-1.3 12.3a1.8 1.8 0 01-1.8 1.7H7.1a1.8 1.8 0 01-1.8-1.7L4 7z" />
            <path d="M9 10V6a3 3 0 016 0v4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
