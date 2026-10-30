import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "خرید اعتباری مصالح ساختمانی",
  description:
    "خرید اعتباری مصالح ساختمانی — اول بار، بعد چک: ثبت سفارش اعتباری، استعلام بانک، بارگذاری چک و ضامن و اعلام بار",
  alternates: { canonical: "/credit" },
};

export default function CreditLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
