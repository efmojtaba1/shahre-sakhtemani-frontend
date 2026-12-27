import type { PriceType } from "@/types/product-price";

/** ترتیب نمایش سطوح قیمت در نمودار و جدول */
export const PRICE_TYPE_ORDER: PriceType[] = [
  "price",
  "sale_price",
  "wholesale_price",
  "credit_price",
  "cost_price",
];

/** رنگ خط هر سطح قیمت در نمودار روند */
export const PRICE_TYPE_COLORS: Record<PriceType, string> = {
  price: "#f97316",
  sale_price: "#e11d48",
  wholesale_price: "#0ea5e9",
  credit_price: "#8b5cf6",
  cost_price: "#10b981",
};
