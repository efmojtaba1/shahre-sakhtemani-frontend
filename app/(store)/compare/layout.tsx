import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "مقایسه محصولات",
  description: "مقایسه مشخصات و قیمت مصالح ساختمانی",
  alternates: { canonical: "/compare" },
  robots: { index: false, follow: true },
};

export default function CompareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
