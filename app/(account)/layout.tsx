import type { Metadata } from "next";
import { AccountGuard } from "@/components/account/AccountGuard";

/** پنل کاربری خصوصی است و نباید ایندکس شود */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountGuard>{children}</AccountGuard>;
}
