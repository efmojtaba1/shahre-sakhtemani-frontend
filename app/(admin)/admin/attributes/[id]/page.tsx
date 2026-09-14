import { use } from "react";
import { AdminAttributeValuesPanel } from "@/components/organisms/admin/AdminAttributeValuesPanel";

export const metadata = { title: "مقادیر ویژگی" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminAttributeValuesPanel attributeId={id} />;
}
