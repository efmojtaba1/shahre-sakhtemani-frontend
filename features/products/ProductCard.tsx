import Link from "next/link";
import { Price, Rating, DiscountBadge } from "@/components/ui/PriceRating";
import { layout } from "@/lib/design-tokens";
import type { Product } from "@/lib/api/products";
import { num } from "@/lib/api/products";
import { cn } from "@/lib/utils";

/**
 * Product card per Figma "Product-Cart" instance (300×440):
 * heart + discount badge → image 220×265 → title → price row → buy button + stars
 */
export function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex w-full flex-col rounded-2xl bg-surface p-4 shadow-[0_1px_4px_rgba(112,112,143,0.12)] transition-shadow hover:shadow-[0_4px_16px_rgba(112,112,143,0.18)]",
        className,
      )}
    >
      {/* top row: favorite + discount */}
      <div className="flex items-start justify-between">
        <button
          aria-label="افزودن به علاقه‌مندی‌ها"
          className="text-ink-faint transition-colors hover:text-danger"
        >
          <HeartIcon />
        </button>
        <DiscountBadge percent={num(product.discount_percent)} />
      </div>

      <Link
        href={`/products/${product.slug}`}
        className="mx-auto my-3 block aspect-[220/265] w-[72%] overflow-hidden rounded-lg"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image ?? "/product-placeholder.svg"}
          alt={product.title}
          className="h-full w-full object-contain transition-transform group-hover:scale-105"
          loading="lazy"
        />
      </Link>

      <h3 className="mb-2 line-clamp-2 min-h-11 text-sm font-medium text-ink">
        <Link href={`/products/${product.slug}`}>{product.title}</Link>
      </h3>

      <div className="mb-3">
        <Price value={num(product.final_price) || num(product.price)} old={num(product.price)} />
      </div>

      <div className="mt-auto flex items-center justify-between">
        <button
          aria-label="افزودن به سبد"
          className="flex size-10 items-center justify-center rounded-full bg-surface-lavender text-primary transition-colors hover:bg-primary hover:text-white"
        >
          <BuyIcon />
        </button>
        <Rating value={num(product.rating)} size={16} />
      </div>
    </div>
  );
}

function HeartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 20.5s-7.5-4.7-9.3-9.4C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.6-1.8 4.7-9.3 9.4-9.3 9.4z" />
    </svg>
  );
}

function BuyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M6 7h12l1.2 12.2a1.8 1.8 0 01-1.8 1.8H6.6a1.8 1.8 0 01-1.8-1.8L6 7z" />
      <path d="M9 9V6a3 3 0 016 0v3" />
    </svg>
  );
}
