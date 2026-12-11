import type { Metadata } from "next";

/** پنل تأمین‌کننده خصوصی است و نباید ایندکس شود */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SupplierLayout({ children }: { children: React.ReactNode }) {
  return children;
}
