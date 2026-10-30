import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "صادرات مصالح ساختمانی",
  description:
    "صادرات مصالح ساختمانی به عراق، افغانستان و امارات — ثبت درخواست صادرات، هماهنگی بارگیری و اسناد گمرکی با شهر ساختمانی",
  alternates: { canonical: "/export" },
};

export default function ExportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
