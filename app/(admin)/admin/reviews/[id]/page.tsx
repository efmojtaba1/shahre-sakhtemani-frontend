import { use } from "react";
import { AdminReviewDetailPanel } from "@/components/organisms/admin/AdminReviewDetailPanel";

export const metadata = { title: "جزئیات دیدگاه" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminReviewDetailPanel id={Number(id)} />;
}
