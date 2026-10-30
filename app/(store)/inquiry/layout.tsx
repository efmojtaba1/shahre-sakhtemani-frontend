import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "استعلام قیمت کالای غیرموجود",
  description:
    "کالای موردنظرتان در سایت نیست؟ مشخصات و مقدار را ثبت کنید — کارشناسان شهر ساختمانی قیمت را تلفنی یا پیامکی اعلام می‌کنند",
  alternates: { canonical: "/inquiry" },
};

export default function InquiryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
