import type { Metadata } from "next";
import { MobileCart } from "@/features/cart/MobileCart";

export const metadata: Metadata = { title: "سبد خرید" };

/** Mobile cart per Figma «card-detail» frame */
export default function CartPage() {
  return <MobileCart />;
}
