import type { Metadata } from "next";

/** صفحه بازگشت از OAuth - هرگز نباید ایندکس شود */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthCallbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
