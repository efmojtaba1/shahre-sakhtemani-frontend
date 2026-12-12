import { AdminSupplierApplicationsListPanel } from "@/components/organisms/admin/AdminSupplierApplicationsListPanel";

export const metadata = { title: "همکاران" };

/** لیست همکاران تأییدشده — همان پنل درخواست‌ها با فیلتر approved */
export default function Page() {
  return (
    <AdminSupplierApplicationsListPanel
      kind="approved-partners"
      showCreateButton
    />
  );
}
