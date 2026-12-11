import type { Metadata } from "next";

/** صفحه پرداخت لینک - هرگز نباید ایندکس شود */
export const metadata: Metadata = {
  title: "پرداخت لینک",
  robots: { index: false, follow: false },
};

export default function PayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
