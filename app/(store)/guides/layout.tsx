import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "راهنمای خرید مصالح ساختمانی",
  description:
    "راهنمای جامع خرید مصالح — سیمان، گچ، سفال، آجر و تایل؛ نکات اجرایی، محاسبه مقدار و انتخاب نوع محصول برای هر بخش از ساختمان",
  alternates: { canonical: "/guides" },
};

export default function GuidesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
