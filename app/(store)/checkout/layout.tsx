import type { Metadata } from "next";

/** سبد/تسویه‌حساب приватный است و نباید ایندکس شود */
export const metadata: Metadata = {
  title: "تسویه حساب",
  robots: { index: false, follow: false },
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
