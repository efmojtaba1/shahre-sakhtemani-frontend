"use client";

import Image from "next/image";
import { useCartStore, lineKey } from "@/stores/cart";
import { Price } from "@/components/ui/PriceRating";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Cart drawer — right-side overlay per Figma "Card" frame (431px wide),
 * Digikala-style slide-in cart.
 */
export function CartDrawer() {
  const { lines, isOpen, close, remove, setQty, total } = useCartStore();

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 transition-[visibility] duration-300",
        isOpen ? "visible" : "invisible",
      )}
      aria-hidden={!isOpen}
    >
      {/* backdrop */}
      <div
        className={cn(
          "absolute inset-0 bg-ink/40 transition-opacity duration-300",
          isOpen ? "opacity-100" : "opacity-0",
        )}
        onClick={close}
      />

      {/* panel — چپ (طبق فیگما: سبد از چپ وارد می‌شود) */}
      <aside
        className={cn(
          "absolute inset-y-0 left-0 flex w-[431px] max-w-[78vw] flex-col bg-surface shadow-2xl transition-transform duration-300",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <header className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2 className="font-bold text-ink">سبد خرید</h2>
          <button
            onClick={close}
            aria-label="بستن سبد"
            className="flex size-8 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-muted"
          >
            ✕
          </button>
        </header>

        {lines.length === 0 ? (
          <EmptyCart onClose={close} />
        ) : (
          <>
            <div className="flex-1 divide-y divide-border-subtle overflow-y-auto px-5">
              {lines.map((l) => (
                <div key={lineKey(l)} className="flex gap-3 py-4">
                  <Image
                    src={l.image ?? "/images/cement/Saveh-portland-T2.webp"}
                    alt={l.title}
                    width={80}
                    height={80}
                    className="size-20 rounded-lg bg-surface-muted object-contain"
                  />
                  <div className="flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-ink">{l.title}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <QtyStepper
                        qty={l.qty}
                        onChange={(q) => setQty(lineKey(l), q)}
                        onRemove={() => remove(lineKey(l))}
                      />
                      <Price value={l.price * l.qty} size="sm" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <footer className="border-t border-border-subtle px-5 py-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm text-ink-secondary">مبلغ قابل پرداخت</span>
                <Price value={total()} size="lg" />
              </div>
              <Link
                href="/cart"
                onClick={close}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-primary font-medium text-white transition-colors hover:bg-primary-dark"
              >
                ثبت سفارش
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function QtyStepper({
  qty,
  onChange,
  onRemove,
}: {
  qty: number;
  onChange: (q: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {qty === 1 ? (
        <button
          onClick={onRemove}
          aria-label="حذف"
          className="flex size-7 items-center justify-center rounded-full text-danger hover:bg-danger/10"
        >
          🗑
        </button>
      ) : (
        <button
          onClick={() => onChange(qty - 1)}
          className="flex size-7 items-center justify-center rounded-full border border-border-subtle text-ink-secondary hover:bg-surface-muted"
        >
          −
        </button>
      )}
      <span className="num w-6 text-center text-sm">{qty}</span>
      <button
        onClick={() => onChange(qty + 1)}
        className="flex size-7 items-center justify-center rounded-full border border-border-subtle text-primary hover:bg-primary hover:text-white"
      >
        +
      </button>
    </div>
  );
}

function EmptyCart({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex size-24 items-center justify-center rounded-full bg-surface-lavender text-4xl">
        🛒
      </div>
      <p className="font-medium text-ink">سبد خرید شما خالی است!</p>
      <p className="text-sm text-ink-secondary">
        می‌توانید از صفحه اصلی محصولات را مشاهده و اضافه کنید
      </p>
      <Link
        href="/"
        onClick={onClose}
        className="mt-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white hover:bg-primary-dark"
      >
        بازگشت به فروشگاه
      </Link>
    </div>
  );
}
