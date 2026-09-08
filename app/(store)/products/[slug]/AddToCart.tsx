"use client";

import { Button } from "@/components/ui/Button";
import { useCartStore } from "@/stores/cart";
import type { Product } from "@/lib/api/products";

export function AddToCart({
  productId,
  inStock,
}: {
  productId: number;
  inStock: boolean;
}) {
  const add = useCartStore((s) => s.add);
  const open = useCartStore((s) => s.open);

  return (
    <Button
      size="lg"
      className="w-full"
      disabled={!inStock}
      onClick={() => {
        add({
          productId,
          slug: "",
          title: "",
          price: 0,
        });
        open();
      }}
    >
      {inStock ? "افزودن به سبد خرید" : "ناموجود"}
    </Button>
  );
}

// Re-export type so page.tsx passes product fields cleanly
export type { Product };
